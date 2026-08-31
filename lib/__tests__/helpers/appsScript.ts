import { readFileSync } from "node:fs";
import { join } from "node:path";

const CODE_GS = join(import.meta.dirname, "..", "..", "..", "scripts", "apps-script", "Code.gs");

/**
 * The intake script runs on Google, not here, so it can never be imported. It can still be
 * *executed* here: it is plain ES5-ish JavaScript whose only outside contact is four global
 * services. Evaluating the real file with those four stubbed puts the actual deployed logic
 * under test — a re-typed copy of the subject strings would pass while the script drifted.
 */
export type Harness = {
  doPost: (e: unknown) => string;
  secret: string;
  /** Rows appended after the header row, per tab name. */
  rows: Record<string, unknown[][]>;
  /** The header row each tab was created with. */
  headers: Record<string, unknown[]>;
  mail: { subject: string; body: string }[];
  /** Everything the script passed to `console.error`, so a log line can be asserted on. */
  logs: string[];
};

export type HarnessOptions = {
  /** Tabs that already exist in the Sheet, with the header row they carry. */
  existing?: Record<string, unknown[]>;
  /**
   * Make `MailApp.sendEmail` throw, standing in for a Gmail quota being spent or the
   * service being down — the one failure the script is allowed to keep going through.
   */
  mailFails?: Error;
};

export function loadCodeGs(opts: HarnessOptions | Record<string, unknown[]> = {}): Harness {
  // Called either with an options object or, as the older tests do, with the `existing`
  // tab map directly.
  const options: HarnessOptions =
    "existing" in opts || "mailFails" in opts
      ? (opts as HarnessOptions)
      : { existing: opts as Record<string, unknown[]> };
  const existing = options.existing ?? {};
  const src = readFileSync(CODE_GS, "utf8");
  const rows: Record<string, unknown[][]> = {};
  const headers: Record<string, unknown[]> = {};
  const mail: { subject: string; body: string }[] = [];
  const logs: string[] = [];

  const makeSheet = (name: string) => ({
    appendRow: (row: unknown[]) => {
      if (!headers[name]) headers[name] = row;
      else (rows[name] ??= []).push(row);
    },
    setFrozenRows: () => {},
    getRange: (_row: number, col: number) => {
      const range = {
        setFontWeight: () => range,
        setValues: (values: unknown[][]) => {
          const header = (headers[name] ??= []);
          values[0].forEach((v, i) => (header[col - 1 + i] = v));
          return range;
        },
      };
      return range;
    },
    getLastColumn: () => (headers[name] ?? []).length,
  });

  const sheets = new Map<string, ReturnType<typeof makeSheet>>();
  for (const [name, header] of Object.entries(existing)) {
    sheets.set(name, makeSheet(name));
    headers[name] = [...header];
  }

  const SpreadsheetApp = {
    getActive: () => ({
      getSheetByName: (name: string) => sheets.get(name) ?? null,
      insertSheet: (name: string) => {
        const s = makeSheet(name);
        sheets.set(name, s);
        return s;
      },
    }),
  };
  const MailApp = {
    sendEmail: (_to: string, subject: string, body: string) => {
      if (options.mailFails) throw options.mailFails;
      return mail.push({ subject, body });
    },
  };
  const ContentService = {
    MimeType: { JSON: "application/json" },
    createTextOutput: (s: string) => ({ setMimeType: () => s }),
  };

  const factory = new Function(
    "SpreadsheetApp",
    "MailApp",
    "ContentService",
    "console",
    `${src}\nreturn { doPost: doPost, secret: SHARED_SECRET };`,
  );
  const consoleStub = { error: (line: string) => logs.push(String(line)) };
  const { doPost, secret } = factory(SpreadsheetApp, MailApp, ContentService, consoleStub) as {
    doPost: (e: unknown) => string;
    secret: string;
  };

  return { doPost, secret, rows, headers, mail, logs };
}

export function post(h: Harness, body: Record<string, unknown>) {
  return JSON.parse(h.doPost({ postData: { contents: JSON.stringify({ secret: h.secret, ...body }) } }));
}
