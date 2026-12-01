import { ColorPicker } from "@hako/ui";
import { useState } from "react";

const options = [
  { value: "neutral", label: "No color" },
  { value: "slate", label: "Slate", token: "project-slate" },
  { value: "teal", label: "Teal", token: "project-teal" },
  { value: "sky", label: "Sky", token: "project-sky" },
  { value: "rose", label: "Rose", token: "project-rose" },
  { value: "sand", label: "Sand", token: "project-sand" },
  { value: "moss", label: "Moss", token: "project-moss" },
];

export const ProjectColor = () => {
  const [value, setValue] = useState("teal");
  return <ColorPicker label="Color" options={options} value={value} onValueChange={setValue} />;
};

export const NoColor = () => {
  const [value, setValue] = useState("neutral");
  return <ColorPicker label="Color" options={options} value={value} onValueChange={setValue} />;
};
