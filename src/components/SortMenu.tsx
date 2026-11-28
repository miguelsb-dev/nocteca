import type { SortMode } from "../lib/types";
import { MenuSelect } from "./MenuSelect";

type Props = {
  value: SortMode;
  onChange: (value: SortMode) => void;
  playedLabel?: string;
};

export function SortMenu({ value, onChange, playedLabel = "Fecha jugado" }: Props) {
  const options: { value: SortMode; label: string }[] = [
    { value: "alpha", label: "A–Z" },
    { value: "score", label: "Nota" },
    { value: "playedAt", label: playedLabel },
  ];

  return (
    <MenuSelect
      value={value}
      options={options}
      onChange={(v) => onChange(v as SortMode)}
      label="Ordenar por"
      className="sort-menu"
    />
  );
}
