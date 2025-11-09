interface InteractiveTextProps {
  text: string;
  language?: string | null;
  className?: string;
}

export default function InteractiveText({ text, className = "" }: InteractiveTextProps) {
  return <span className={className}>{text}</span>;
}
