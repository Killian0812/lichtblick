/** @jest-environment jsdom */

// SPDX-FileCopyrightText: Copyright (C) 2023-2026 Bayerische Motoren Werke Aktiengesellschaft (BMW AG)<lichtblick@bmwgroup.com>
// SPDX-License-Identifier: MPL-2.0

import showOpenFilePicker from "@lichtblick/suite-base/util/showOpenFilePicker";

const jsonOptions: OpenFilePickerOptions = {
  multiple: true,
  types: [
    { description: "JSON Files", accept: { "application/json": [".json"] } },
  ],
};

describe("showOpenFilePicker", () => {
  const original = window.showOpenFilePicker;

  afterEach(() => {
    window.showOpenFilePicker = original;
    jest.restoreAllMocks();
  });

  it("uses window.showOpenFilePicker when available", async () => {
    const handles = [{ name: "a.json" }] as unknown as FileSystemFileHandle[];
    window.showOpenFilePicker = jest.fn().mockResolvedValue(handles);

    await expect(showOpenFilePicker(jsonOptions)).resolves.toBe(handles);
  });

  it("returns an empty array when the native picker is aborted", async () => {
    window.showOpenFilePicker = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("aborted"), { name: "AbortError" }),
      );

    await expect(showOpenFilePicker(jsonOptions)).resolves.toEqual([]);
  });

  describe("without window.showOpenFilePicker", () => {
    beforeEach(() => {
      (window as { showOpenFilePicker?: unknown }).showOpenFilePicker =
        undefined;
    });

    it("falls back to a file input and wraps picked files in handles", async () => {
      const file = new File(["{}"], "layout.json", {
        type: "application/json",
      });
      const click = jest
        .spyOn(HTMLInputElement.prototype, "click")
        .mockImplementation(function (this: HTMLInputElement) {
          Object.defineProperty(this, "files", { value: [file] });
          this.dispatchEvent(new Event("change"));
        });

      const handles = await showOpenFilePicker(jsonOptions);

      const input = click.mock.contexts[0] as HTMLInputElement;
      expect(input.type).toBe("file");
      expect(input.multiple).toBe(true);
      expect(input.accept).toBe("application/json,.json");
      expect(handles).toHaveLength(1);
      expect(handles[0]?.name).toBe("layout.json");
      await expect(handles[0]?.getFile()).resolves.toBe(file);
    });

    it("returns an empty array when the file input is cancelled", async () => {
      jest
        .spyOn(HTMLInputElement.prototype, "click")
        .mockImplementation(function (this: HTMLInputElement) {
          this.dispatchEvent(new Event("cancel"));
        });

      await expect(showOpenFilePicker(jsonOptions)).resolves.toEqual([]);
    });
  });
});
