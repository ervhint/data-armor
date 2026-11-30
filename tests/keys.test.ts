import { expect, test } from "vitest";
import { firstWrongWord, keysFromWords, makeWords, pickCheckPositions } from "@/lib/keys";

// T-1.1: 24 valid words give the same qor address every time.
test("makeWords gives 24 words that make a qor address", () => {
  const words = makeWords();
  expect(words).toHaveLength(24);
  const { address } = keysFromWords(words);
  expect(address).toMatch(/^qor1[02-9ac-hj-np-z]{38}$/);
  expect(keysFromWords(words).address).toBe(address);
  expect(keysFromWords(makeWords()).address).not.toBe(address);
});

test("keysFromWords refuses words that aren't a valid list", () => {
  const words = makeWords();
  expect(() => keysFromWords(words.slice(0, 23))).toThrow();
  expect(() => keysFromWords([...words.slice(0, 23), "notaword"])).toThrow();
});

// T-1.2 (logic): the backup check asks for 3 different words and names the first wrong one.
test("backup check names the first wrong word", () => {
  const positions = pickCheckPositions();
  expect(new Set(positions).size).toBe(3);
  expect(positions.every((p) => p >= 1 && p <= 24)).toBe(true);

  const words = makeWords();
  const right = Object.fromEntries(positions.map((p) => [p, words[p - 1]]));
  expect(firstWrongWord(words, right)).toBeUndefined();
  expect(firstWrongWord(words, { ...right, [positions[0]]: ` ${words[positions[0] - 1].toUpperCase()} ` })).toBeUndefined();
  expect(firstWrongWord(words, { ...right, [positions[1]]: "wrong" })).toBe(positions[1]);
});
