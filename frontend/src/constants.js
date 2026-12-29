export const GENURI = [
  { value: "actiune", label: "Acțiune" },
  { value: "rpg", label: "RPG" },
  { value: "strategie", label: "Strategie" },
  { value: "indie", label: "Indie" },
];

export const ETICHETE_GEN = Object.fromEntries(
  GENURI.map((g) => [g.value, g.label])
);
