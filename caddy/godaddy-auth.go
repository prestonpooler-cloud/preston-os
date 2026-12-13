package godaddy

import "strings"

// authHeader picks the GoDaddy auth scheme from the token's shape:
//   "KEY:SECRET"           -> classic developer key  -> "sso-key KEY:SECRET"
//   anything else (a PAT)  -> Personal Access Token  -> "Bearer PAT"
// Added at image build time; upstream libdns/godaddy only speaks sso-key.
func authHeader(token string) string {
	token = strings.TrimSpace(token)
	if strings.HasPrefix(token, "Bearer ") || strings.HasPrefix(token, "sso-key ") {
		return token
	}
	if strings.Count(token, ":") == 1 && !strings.ContainsAny(token, ". ") {
		return "sso-key " + token
	}
	return "Bearer " + token
}
