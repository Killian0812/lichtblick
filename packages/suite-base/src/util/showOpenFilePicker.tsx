// SPDX-FileCopyrightText: Copyright (C) 2023-2026 Bayerische Motoren Werke Aktiengesellschaft (BMW AG)<lichtblick@bmwgroup.com>
// SPDX-License-Identifier: MPL-2.0

// This Source Code Form is subject to the terms of the Mozilla Public
// License, v2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/

/**
 * A wrapper around window.showOpenFilePicker that returns an empty array instead of throwing when
 * the user cancels the file picker.
 *
 * window.showOpenFilePicker is only available in Chromium-based browsers and only in secure
 * contexts (HTTPS or localhost). Elsewhere, fall back to an <input type="file"> element and wrap
 * the picked files in minimal handles exposing `getFile()`.
 */
export default async function showOpenFilePicker(
  options?: OpenFilePickerOptions,
): Promise<FileSystemFileHandle[] /* foxglove-depcheck-used: @types/wicg-file-system-access */> {
  if (typeof window.showOpenFilePicker !== "function") {
    return await showInputFilePicker(options);
  }
  try {
    return await window.showOpenFilePicker(options);
  } catch (err: unknown) {
    if ((err as Error).name === "AbortError") {
      return [];
    }
    throw err;
  }
}

function acceptAttribute(options?: OpenFilePickerOptions): string {
  const accepts = (options?.types ?? []).flatMap(({ accept }) =>
    Object.entries(accept ?? {}).flatMap(([mimeType, extensions]) => [
      mimeType,
      ...(Array.isArray(extensions) ? extensions : [extensions]),
    ]),
  );
  return [...new Set(accepts)].join(",");
}

async function showInputFilePicker(
  options?: OpenFilePickerOptions,
): Promise<FileSystemFileHandle[]> {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = options?.multiple ?? false;
  input.accept = acceptAttribute(options);

  const files = await new Promise<File[]>((resolve) => {
    input.addEventListener("change", () => {
      resolve(Array.from(input.files ?? []));
    });
    input.addEventListener("cancel", () => {
      resolve([]);
    });
    input.click();
  });

  return files.map(
    (file) =>
      ({
        kind: "file",
        name: file.name,
        getFile: async () => file,
      }) as unknown as FileSystemFileHandle,
  );
}
