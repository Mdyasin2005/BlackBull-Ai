
"use client";

import BullMark from "./BullMark";
import {
  Zap,
  Code2,
  BookOpen,
  BarChart3,
} from "lucide-react";

interface WelcomeScreenProps {
  onQuickAction?: (prompt: string) => void;
}

export default function WelcomeScreen({
  onQuickAction,
}: WelcomeScreenProps) {
  const quickActions = [
    {
      label: "Get Ideas",
      icon: <Zap size={19} />,
      prompt: "Give me some creative and innovative project ideas.",
    },
    {
      label: "Write Code",
      icon: <Code2 size={19} />,
      prompt: "Help me write and understand code.",
    },
    {
      label: "Learn",
      icon: <BookOpen size={19} />,
      prompt: "Teach me a new technical concept step by step.",
    },
    {
      label: "Analyze",
      icon: <BarChart3 size={19} />,
      prompt: "Help me analyze a problem or dataset.",
    },
  ];

  return (
    <div className="welcome-content">
      <div className="bull-logo">
        <BullMark size={76} />
      </div>

      <h1>
        Black<span>Bull</span>
      </h1>

      <p>
        Your AI Agent. Smarter. Stronger. Together.
      </p>

      <div className="quick-actions">
        {quickActions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => onQuickAction?.(action.prompt)}
          >
            {action.icon}
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
