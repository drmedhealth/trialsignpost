import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EligibilitySection } from "@/features/trial/EligibilitySection";

import { AiNotice, Disclaimer } from "./Notices";
import { StatusBadge } from "./StatusBadge";

describe("UI", () => {
  it("status badges always carry text, not colour alone", () => {
    render(<StatusBadge status="NOT_YET_RECRUITING" />);
    expect(screen.getByText("Not yet recruiting")).toBeInTheDocument();
  });

  it("disclaimers use the required wording", () => {
    render(
      <>
        <Disclaimer />
        <AiNotice />
      </>,
    );
    expect(
      screen.getByText(/Not medical advice\. Talk to your doctor before joining a trial\./),
    ).toBeInTheDocument();
    expect(screen.getByText(/may contain mistakes/)).toBeInTheDocument();
  });

  it("renders official criteria with AI highlights as labelled badges", () => {
    render(
      <EligibilitySection
        text={"Inclusion Criteria:\n\n* Adults\n\nExclusion Criteria:\n\n* Pregnancy"}
        assessments={{ I1: "might_match", E1: "might_not_match" }}
      />,
    );
    expect(screen.getByText("Adults")).toBeInTheDocument();
    expect(screen.getByText("AI: Might match")).toBeInTheDocument();
    expect(screen.getByText("AI: Might not match")).toBeInTheDocument();
  });
});
