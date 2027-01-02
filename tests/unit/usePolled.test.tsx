import { renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePolled } from "@/instant/hooks";

const slow = <T,>(value: T, ms: number) => new Promise<T>((r) => setTimeout(() => r(value), ms));

describe("usePolled", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("shows data when a load takes longer than the refresh interval", async () => {
    const { result } = renderHook(() => usePolled(() => slow("job", 7000), 5000));
    for (let i = 0; i < 20; i++) await act(() => vi.advanceTimersByTimeAsync(1000)); // one act per second, so the screen refreshes between ticks
    expect(result.current.data).toBe("job");
  });

  it("reload() still replaces a load that is in flight", async () => {
    let n = 0;
    const { result } = renderHook(() => usePolled(() => slow(++n, 3000), null));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    act(() => result.current.reload());
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(result.current.data).toBe(2);
  });
});
