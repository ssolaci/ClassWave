# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied (`allow read, write: if false;`).
2. **Song Creation Integrity**:
   - Required fields: `title` (1..50 chars), `artistName` (1..20 chars), `className` (1..20 chars), `genre` (strict enum), `description` (1..300 chars), `sourceType` (`'link'` | `'file'`), `audioUrl` (1..750000 chars), `hasChunks` (bool), `chunkCount` (0..8), `coverIndex` (0..2), `views` (0), `likes` (0), `reactions` (exact 4 keys `fire`, `heart`, `headphones`, `clap` all initialized to `0`), `status` (`'active'`), `createdAt == request.time`.
   - No extra/shadow keys allowed (`keys().hasOnly(...)`).
   - External links must start with `https://` or `http://` when `sourceType == 'link'`.
3. **Song Updates (Counter-Only vs Teacher Moderation)**:
   - Students (non-admin) may ONLY increment `views` by `+1`, toggle `likes` by `+1` or `-1` (never below 0), or increment a reaction counter by `+1`. They CANNOT edit `title`, `artistName`, `className`, `genre`, `description`, `audioUrl`, `status`, or `createdAt`.
   - Only Teacher Admin (`isAdmin()` via verified Google admin account OR valid `modHash` from the Teacher Admin passcode) may transition `status` from `'active'` to `'deleted'`.
   - Hard `delete` is strictly restricted to verified Google Admin (`isAdmin()`).
4. **Comment Integrity**:
   - Subcollection `/songs/{songId}/comments/{commentId}` validates parent `/songs/{songId}` exists and is `'active'`.
   - `authorName` (1..20 chars), `content` (1..150 chars), `status == 'active'`, `createdAt == request.time`.
   - Students cannot update or delete comments. Only Teacher Admin can soft-delete (`status: 'deleted'`) or hard-delete comments.
5. **Query & Read Protection**:
   - `allow get` and `allow list` only expose documents with `resource.data.status == 'active'` (or `isAdmin()`), preventing students from reading deleted items or `modHash` proofs.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail)
1. **Title Overflow**: `title` > 50 characters -> `PERMISSION_DENIED`.
2. **Artist Name Overflow**: `artistName` > 20 characters -> `PERMISSION_DENIED`.
3. **Description Overflow**: `description` > 300 characters -> `PERMISSION_DENIED`.
4. **Comment Overflow**: `content` > 150 characters -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Creating a song with an unexpected key `isFeatured: true` -> `PERMISSION_DENIED`.
6. **Inflated Initial Likes**: Creating a song with `likes: 999` or `views: 500` -> `PERMISSION_DENIED`.
7. **Timestamp Spoofing**: Creating a song or comment with a backdated/future `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Invalid Genre Enum**: Creating a song with `genre: "Unknown"` -> `PERMISSION_DENIED`.
9. **Unauthorized Metadata Edit**: Student attempting to update `title` or `artistName` on an existing song -> `PERMISSION_DENIED`.
10. **Counter Manipulation**: Student attempting to jump `likes` by `+100` or decrement `likes` below `0` -> `PERMISSION_DENIED`.
11. **Unauthorized Delete**: Student attempting `deleteDoc` on another student's song or comment -> `PERMISSION_DENIED`.
12. **Fake Teacher Moderation**: Student attempting to set `status: 'deleted'` without a valid `modHash` or `isAdmin()` -> `PERMISSION_DENIED`.
