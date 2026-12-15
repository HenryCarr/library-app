# Library Server API (version 1)

Any server that provides these endpoints can hold a library for the Library App. The reference implementation is `server/server.mjs`.

## The model

A library is a tree of folders and files, exactly as it is on disk or on Google Drive:

- the material itself, for example `Musicals/Chess/Anthem - Piano-Vocal.pdf`;
- the catalogue in `_library/`:
  - `library.json` (the settings);
  - one JSON file per record in `items/`, `songs/`, `works/`, `characters/` and `creators/`;
  - one JSON file per change-log entry in `log/`.

The server stores and serves that tree. It does not need to understand the catalogue: all catalogue logic lives in the app. That keeps the server small, and it means a library can move between Google Drive, a computer and a server just by copying the folder.

## Conventions

- **Paths:**
  - Paths use forward slashes and are relative to the library's root folder.
  - A path containing `.` or `..` segments, or one that resolves outside the root, is rejected with **400**.
- **Authentication:**
  - The access key is sent as `Authorization: Bearer <key>`.
  - Without a valid key the server answers **401**.
  - A key that can only view, used for a change, gets **403**.
- **Errors:** a missing file or folder gives **404**. The app relies on 404s to tell whether something exists.
- **Browsers:** the server must answer CORS preflight requests and expose the `X-Modified` header, because the app usually runs at a different web address from the server.

## Endpoints

All of them sit under `/api/v1/`.

| Method and endpoint | Does | Answer |
|---|---|---|
| `GET info` | Identifies the library and the caller | `{api:"1", name, user, role}`, where role is `viewer` or `editor` |
| `GET stat?path=` | Says whether a path exists and what it is | `{kind:"file"|"directory", size, modified}`, or 404 |
| `GET list?path=` | Lists a folder (an empty path means the root) | `{entries:[{name, kind, size?, modified?}]}`, or 404 |
| `GET json-dir?path=` | Returns every `.json` file in a folder, parsed, in one request. Used to open a library quickly | `{files:[object, …]}`, or 404 |
| `GET file?path=` | Downloads a file | The bytes, with `Content-Type` and an `X-Modified` header (milliseconds since 1970); or 404 |
| `PUT file?path=` | Creates or replaces a file. Missing parent folders are created. The file must appear whole or not at all (write to a temporary name, then rename) | `{ok:true}` |
| `DELETE file?path=` | Deletes a file, or a folder and everything in it | `{ok:true}`, or 404 |
| `POST mkdir?path=` | Creates a folder and any missing parents | `{ok:true}` |

## Roles

| Role | Can |
|---|---|
| `viewer` | Use every `GET` endpoint |
| `editor` | Use everything |

Finer permissions can be added later without changing these endpoints. For example:

- per-library keys;
- keys limited to some folders;
- a curator role that can delete.

## Versioning

- New endpoints may be added to version 1.
- A change that would break the app gets a new prefix (`/api/v2/`), and the server keeps `/api/v1/` working until every app copy has updated.
