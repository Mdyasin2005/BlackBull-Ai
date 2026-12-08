
interface BullMarkProps {
  size?: number;
}

export default function BullMark({ size = 43 }: BullMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Black Bull logo"
      style={{ display: "block", flexShrink: 0 }}
    >
      <path
        d="M44 35 C29 32 19 23 13 12 C12 28 18 40 33 46"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M56 35 C71 32 81 23 87 12 C88 28 82 40 67 46"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M34 39 C29 49 29 67 39 78 L50 88 L61 78 C71 67 71 49 66 39"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M34 47 L44 57 L39 68 M66 47 L56 57 L61 68"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M43 75 L50 80 L57 75 M44 63 L50 67 L56 63"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
