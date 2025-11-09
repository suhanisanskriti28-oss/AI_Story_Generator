import PromptBuilder from "../PromptBuilder";

export default function PromptBuilderExample() {
  return <PromptBuilder onGenerate={(projectId, storyId) => console.log("Generated:", projectId, storyId)} template={undefined} projectId={null} />;
}
