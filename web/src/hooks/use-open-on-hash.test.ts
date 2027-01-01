// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useOpenOnHash } from "./use-open-on-hash";

function addLink(href: string) {
  const link = document.createElement("a");
  link.setAttribute("href", href);
  const label = document.createElement("span");
  link.append(label);
  document.body.append(link);
  return label;
}

describe("useOpenOnHash", () => {
  afterEach(() => {
    document.body.replaceChildren();
    window.history.replaceState(null, "", "/");
  });

  it("URLのハッシュが一致すれば、最初から開く", () => {
    window.history.replaceState(null, "", "/#qa-1");
    expect(renderHook(() => useOpenOnHash("qa-1")).result.current[0]).toBe(
      true
    );
    expect(renderHook(() => useOpenOnHash("qa-2")).result.current[0]).toBe(
      false
    );
  });

  it("閉じたあとに同じ目次をもう一度選んでも開く", () => {
    window.history.replaceState(null, "", "/#qa-1");
    const label = addLink("#qa-1");
    const { result } = renderHook(() => useOpenOnHash("qa-1"));

    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);

    act(() => label.click());
    expect(result.current[0]).toBe(true);
  });

  it("別の項目の目次を選んでも開かない", () => {
    const label = addLink("#qa-2");
    const { result } = renderHook(() => useOpenOnHash("qa-1"));
    act(() => label.click());
    expect(result.current[0]).toBe(false);
  });
});
