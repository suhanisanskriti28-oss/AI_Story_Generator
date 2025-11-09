import OutputPreview from "../OutputPreview";

export default function OutputPreviewExample() {
  return <OutputPreview projectId={null} storyId={null} onRegenerate={(p, s) => console.log("Regenerate", p, s)} />;
}
