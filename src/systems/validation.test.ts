import { describe, it, expect } from "vitest";
import { validateNickname, validateRoomCode, normalizeRoomCode, nicknameKey, generateRoomCode } from "./validation";

describe("validateNickname", () => {
  it("accepts a normal Thai nickname", () => {
    expect(validateNickname("นักพัฒนาเมือง99").ok).toBe(true);
  });

  it("accepts a normal English nickname", () => {
    expect(validateNickname("CityBuilder").ok).toBe(true);
  });

  it("rejects an empty or whitespace-only nickname", () => {
    expect(validateNickname("").ok).toBe(false);
    expect(validateNickname("   ").ok).toBe(false);
  });

  it("rejects a nickname shorter than 2 characters", () => {
    expect(validateNickname("A").ok).toBe(false);
  });

  it("rejects a nickname longer than 16 characters", () => {
    expect(validateNickname("A".repeat(17)).ok).toBe(false);
  });

  it("accepts exactly 16 characters", () => {
    expect(validateNickname("A".repeat(16)).ok).toBe(true);
  });

  it("rejects disallowed symbols", () => {
    expect(validateNickname("<script>").ok).toBe(false);
    expect(validateNickname("test@site").ok).toBe(false);
  });

  it("rejects a basic profanity match case-insensitively", () => {
    expect(validateNickname("FuckYou").ok).toBe(false);
  });

  it("trims surrounding whitespace in the cleaned value", () => {
    expect(validateNickname("  test  ").clean).toBe("test");
  });
});

describe("nicknameKey", () => {
  it("lowercases and trims for a stable dedupe key", () => {
    expect(nicknameKey("  Test Player  ")).toBe("test player");
  });

  it("strips slashes so it is always a valid Firestore doc id", () => {
    expect(nicknameKey("a/b\\c")).toBe("a_b_c");
  });

  it("falls back to a default for an empty key", () => {
    expect(nicknameKey("   ")).toBe("player");
  });

  it("treats case/whitespace variants of the same name as a duplicate within a room", () => {
    // This is exactly the collision check api/join.ts runs against existing players.
    const existingKeys = new Set(["somchai"]);
    expect(existingKeys.has(nicknameKey("Somchai"))).toBe(true);
    expect(existingKeys.has(nicknameKey("  somchai  "))).toBe(true);
    expect(existingKeys.has(nicknameKey("Somchai99"))).toBe(false);
  });
});

describe("room codes", () => {
  it("validates well-formed codes", () => {
    expect(validateRoomCode("TC7K")).toBe(true);
    expect(validateRoomCode("ABCDEFGH")).toBe(true);
  });

  it("rejects malformed codes", () => {
    expect(validateRoomCode("")).toBe(false);
    expect(validateRoomCode("ab")).toBe(false); // too short, and lowercase before normalize
    expect(validateRoomCode("TOO-LONG-CODE")).toBe(false);
  });

  it("normalizes to uppercase trimmed", () => {
    expect(normalizeRoomCode("  tc7k  ")).toBe("TC7K");
  });

  it("generates a 4-character code made of safe characters", () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(4);
    expect(validateRoomCode(code)).toBe(true);
  });
});
