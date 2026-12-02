// One drawn arrow set, one stroke weight, sized to the text: ne (opens elsewhere), left (back), right (then).
const PATHS = {
  ne: "M4.5 11.5 11.5 4.5M6 4.5h5.5V10",
  left: "M12.5 8h-9M7.5 4 3.5 8l4 4",
  right: "M3.5 8h9M8.5 4l4 4-4 4",
};

export default function Arrow({ dir = "ne" }: { dir?: keyof typeof PATHS }) {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d={PATHS[dir]} />
    </svg>
  );
}
