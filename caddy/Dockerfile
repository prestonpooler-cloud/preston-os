# Caddy with the GoDaddy DNS plugin (github.com/caddy-dns/godaddy), for the *.home wildcard cert.
# Built by .github/workflows/caddy-image.yml and pushed to ghcr.io/prestonpooler-cloud/caddy-godaddy.
#
# GoDaddy's developer portal now hands out Personal Access Tokens (Bearer auth), but upstream
# libdns/godaddy hard-codes "sso-key". We patch it here so GODADDY_TOKEN can be either a PAT
# or a classic "KEY:SECRET" pair. See godaddy-auth.go.
FROM caddy:2-builder AS builder
ARG LIBDNS_GODADDY_VERSION=v1.1.0
RUN git clone --depth 1 --branch ${LIBDNS_GODADDY_VERSION} https://github.com/libdns/godaddy /src/godaddy
COPY godaddy-auth.go /src/godaddy/auth.go
RUN cd /src/godaddy \
 && sed -i 's/"sso-key "+p.APIToken/authHeader(p.APIToken)/g' provider.go \
 && ! grep -q '"sso-key "' provider.go \
 && grep -c 'authHeader(p.APIToken)' provider.go
RUN xcaddy build \
    --with github.com/caddy-dns/godaddy \
    --with github.com/libdns/godaddy=/src/godaddy

FROM caddy:2
COPY --from=builder /usr/bin/caddy /usr/bin/caddy
