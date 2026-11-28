<?php
declare(strict_types=1);

/**
 * Desplegar en: ~/www/noctgame/api/nocteca-sync.php
 * (el sitio /nocteca es static y no ejecuta PHP en Alwaysdata)
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Nocteca-Token');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method']);
    exit;
}

$home = getenv('HOME') ?: ('/home/' . get_current_user());
$secretFile = $home . '/private/nocteca/admin_secret';
$secret = is_readable($secretFile) ? trim((string) file_get_contents($secretFile)) : '';
if ($secret === '') {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'server_secret']);
    exit;
}

$expectedToken = hash('sha256', $secret . ':nocteca-sync');
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
$token = $_SERVER['HTTP_X_NOCTECA_TOKEN'] ?? '';
if (preg_match('/^Bearer\s+(\S+)/i', $auth, $m)) {
    $token = $m[1];
}
if (!hash_equals($expectedToken, $token)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'unauthorized']);
    exit;
}

$raw = file_get_contents('php://input') ?: '';
$payload = json_decode($raw, true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'json']);
    exit;
}

$library = $payload['library'] ?? null;
$profile = $payload['profile'] ?? null;
if (!is_array($library) || !isset($library['games']) || !is_array($library['games'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'library']);
    exit;
}
if (!is_array($profile)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'profile']);
    exit;
}

$siteRoot = $home . '/www/nocteca';
$snapDir = $siteRoot . '/snapshot';
$mediaDir = $snapDir . '/media';
if (!is_dir($snapDir) && !mkdir($snapDir, 0755, true)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'snapshot_dir']);
    exit;
}
if (!is_dir($mediaDir) && !mkdir($mediaDir, 0755, true)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'media_dir']);
    exit;
}

function nocteca_save_data_url(string $dataUrl, string $destBase): ?string
{
    if (!preg_match('#^data:(image/(png|jpeg|jpg|webp|gif|avif|bmp));base64,#i', $dataUrl, $m)) {
        return null;
    }
    $ext = strtolower($m[2]);
    if ($ext === 'jpeg') {
        $ext = 'jpg';
    }
    $bin = base64_decode(substr($dataUrl, strpos($dataUrl, ',') + 1), true);
    if ($bin === false || $bin === '') {
        return null;
    }
    // Nombre único por contenido → evita caché del navegador al cambiar portada
    $hash = substr(hash('sha256', $bin), 0, 12);
    $path = $destBase . '-' . $hash . '.' . $ext;
    if (file_put_contents($path, $bin) === false) {
        return null;
    }
    return basename($path);
}

function nocteca_materialize_image(?string $value, string $mediaDir, string $id, string $kind, int $i = 0): ?string
{
    if ($value === null || $value === '') {
        return $value;
    }
    if (str_starts_with($value, 'data:image/')) {
        $safe = preg_replace('/[^a-zA-Z0-9_-]/', '', $id) ?: 'item';
        $base = $mediaDir . '/' . $safe . '-' . $kind . ($i > 0 ? '-' . $i : '');
        $file = nocteca_save_data_url($value, $base);
        if ($file) {
            return '/snapshot/media/' . $file;
        }
        // Nunca dejar data-URLs enormes en library.json (rompe sync / no se ve el cambio)
        http_response_code(400);
        echo json_encode([
            'ok' => false,
            'error' => 'image_materialize',
            'id' => $id,
            'kind' => $kind,
        ]);
        exit;
    }
    return $value;
}

function nocteca_game_ts(array $game): int
{
    $raw = $game['updatedAt'] ?? $game['addedAt'] ?? '';
    if (!is_string($raw) || $raw === '') {
        return 0;
    }
    $t = strtotime($raw);
    return $t === false ? 0 : $t;
}

$incoming = [];
foreach ($library['games'] as $game) {
    if (!is_array($game) || empty($game['id'])) {
        continue;
    }
    $id = (string) $game['id'];
    $game['cover'] = nocteca_materialize_image(
        isset($game['cover']) ? (string) $game['cover'] : null,
        $mediaDir,
        $id,
        'cover',
    );
    if (!empty($game['screenshots']) && is_array($game['screenshots'])) {
        $shots = [];
        foreach (array_values($game['screenshots']) as $idx => $shot) {
            $shots[] = nocteca_materialize_image((string) $shot, $mediaDir, $id, 'shot', (int) $idx) ?? $shot;
        }
        $game['screenshots'] = $shots;
    }
    $incoming[$id] = $game;
}

// Fusionar con lo ya guardado: por id gana el updatedAt más reciente.
// Así un localStorage viejo nunca puede borrar/pisar ediciones más nuevas del servidor.
$existingPath = $snapDir . '/library.json';
$byId = [];
if (is_readable($existingPath)) {
    $existing = json_decode((string) file_get_contents($existingPath), true);
    if (is_array($existing) && !empty($existing['games']) && is_array($existing['games'])) {
        foreach ($existing['games'] as $game) {
            if (!is_array($game) || empty($game['id'])) {
                continue;
            }
            $byId[(string) $game['id']] = $game;
        }
        // Backup rotativo antes de escribir
        @copy($existingPath, $snapDir . '/library.prev.json');
    }
}

foreach ($incoming as $id => $game) {
    if (!isset($byId[$id]) || nocteca_game_ts($game) >= nocteca_game_ts($byId[$id])) {
        $byId[$id] = $game;
    }
}

$gamesOut = array_values($byId);

if (!empty($profile['photo']) && is_string($profile['photo'])) {
    $profile['photo'] = nocteca_materialize_image($profile['photo'], $mediaDir, 'profile', 'photo')
        ?? $profile['photo'];
}

$libraryOut = [
    'version' => 1,
    'games' => $gamesOut,
    'updatedAt' => gmdate('Y-m-d\TH:i:s.000\Z'),
];

$libJson = json_encode($libraryOut, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
$profJson = json_encode($profile, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
if ($libJson === false || $profJson === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'encode']);
    exit;
}

if (file_put_contents($snapDir . '/library.json', $libJson . "\n") === false
    || file_put_contents($snapDir . '/profile.json', $profJson . "\n") === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'write']);
    exit;
}

echo json_encode([
    'ok' => true,
    'games' => count($gamesOut),
    'updatedAt' => $libraryOut['updatedAt'],
]);
