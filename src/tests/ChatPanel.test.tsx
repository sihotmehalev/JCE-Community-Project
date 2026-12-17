import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import ChatPanel from "../components/ui/ChatPanel";

describe("ChatPanel", () => {
  test("does not render while closed", () => {
    const { container } = render(
      <ChatPanel
        isOpen={false}
        onClose={vi.fn()}
        messages={[]}
        newMsg=""
        setNewMsg={vi.fn()}
        onSend={vi.fn()}
        chatPartnerName="Dana"
        currentUserId="current-user"
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  test("focuses the message field, labels messages, and supports sending and closing", async () => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSend = vi.fn();
    const setNewMsg = vi.fn();
    render(
      <ChatPanel
        isOpen
        onClose={onClose}
        messages={[
          { id: "self", senderId: "current-user", text: "My message" },
          { id: "other", senderId: "other-user", text: "Their message" },
        ]}
        newMsg=""
        setNewMsg={setNewMsg}
        onSend={onSend}
        chatPartnerName="Dana"
        currentUserId="current-user"
      />,
    );

    const messageInput = screen.getByPlaceholderText("כתוב הודעה...");
    expect(messageInput).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Dana" })).toBeInTheDocument();
    expect(screen.getByText("My message").parentElement).toHaveClass("text-right");
    expect(screen.getByText("Their message").parentElement).toHaveClass("text-left");

    fireEvent.change(messageInput, { target: { value: "hello" } });
    expect(setNewMsg).toHaveBeenCalledWith("hello");

    await user.keyboard("{Enter}");
    expect(onSend).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "סגור צ'אט" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
