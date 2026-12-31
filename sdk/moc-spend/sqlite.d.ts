import type { Book, Policy } from "./index.js";
export interface StoredBook extends Book {
  close(): void;
}
export function openBook(
  filename: string,
  config: Policy,
  options?: { create?: boolean },
): StoredBook;
