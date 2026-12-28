import { exists, insertRow } from "../db/queryHelpers";

const TABLE = "revoked_tokens";

export const securityRepository = {
  revokeToken(jti: string): number {
    return insertRow(TABLE, { jti });
  },

  isTokenRevoked(jti: string): boolean {
    return exists(TABLE, { jti });
  },
};
