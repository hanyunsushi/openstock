"""Run in the existing Authentik `ak shell` only after a database backup."""
import json
import os
from hashlib import sha256
from pathlib import Path

from django.core import serializers
from django.db import transaction
from django.test import RequestFactory

from authentik.core.models import Application, Group, User
from authentik.crypto.models import CertificateKeyPair
from authentik.flows.models import Flow
from authentik.providers.oauth2.models import OAuth2Provider, ScopeMapping, RedirectURI

CLIENT = "openstock"
SLUG = "openstock"
CALLBACKS = [
    "https://stock.kreeper.cc/api/auth/callback/authentik",
    "https://console.kreeper.cc/api/openstock/auth/callback/authentik",
]


def protected_digest():
    objects = [
        OAuth2Provider.objects.exclude(client_id=CLIENT).order_by("pk"),
        Application.objects.exclude(slug=SLUG).order_by("pk"),
        User.objects.order_by("pk"),
        Group.objects.order_by("pk"),
    ]
    return sha256("".join(serializers.serialize("json", rows) for rows in objects).encode()).hexdigest()


with transaction.atomic():
    before = protected_digest()
    assert Group.objects.filter(name="authentik Admins").exists()
    assert not OAuth2Provider.objects.filter(name="OpenStock").exclude(client_id=CLIENT).exists()
    provider, created = OAuth2Provider.objects.get_or_create(
        client_id=CLIENT,
        defaults={
            "name": "OpenStock",
            "client_type": "confidential",
            "authorization_flow": Flow.objects.get(slug="default-provider-authorization-implicit-consent"),
            "invalidation_flow": Flow.objects.get(slug="default-provider-invalidation-flow"),
            "signing_key": CertificateKeyPair.objects.get(name="authentik Self-signed Certificate"),
            "grant_types": ["authorization_code"],
            "issuer_mode": "per_provider",
            "access_code_validity": "minutes=1",
            "access_token_validity": "minutes=15",
        },
    )
    assert provider.name == "OpenStock" and provider.client_type == "confidential"
    assert provider.client_secret
    existing = Application.objects.filter(slug=SLUG).first()
    assert not existing or existing.provider_id == provider.pk
    redirects = [RedirectURI(matching_mode="strict", url=uri) for uri in CALLBACKS]
    if not created:
        assert provider.redirect_uris == redirects, "Existing callbacks differ; inspect instead of overwriting."
    provider.redirect_uris = redirects
    provider.save()
    mappings = [ScopeMapping.objects.get(managed=f"goauthentik.io/providers/oauth2/scope-{scope}") for scope in ("openid", "profile", "email")]
    if created:
        provider.property_mappings.set(mappings)
    assert set(provider.property_mappings.values_list("pk", flat=True)) == {mapping.pk for mapping in mappings}
    app, _ = Application.objects.get_or_create(slug=SLUG, defaults={"name": "OpenStock", "provider": provider, "meta_launch_url": "https://console.kreeper.cc/openstock/dashboard", "open_in_new_tab": False})
    assert app.provider_id == provider.pk
    assert app.bindings.count() == 0
    # The profile claim is evaluated by Authentik, not supplied by the browser.
    admin = Group.objects.get(name="authentik Admins").users.first()
    assert admin is not None
    req = RequestFactory().get("/")
    req.user = admin
    profile = mappings[1].evaluate(admin, req)
    assert "authentik Admins" in profile["groups"]
    assert protected_digest() == before, "Unrelated identity configuration changed."

credential_lines = {
    "AUTHENTIK_CLIENT_ID": CLIENT,
    "AUTHENTIK_CLIENT_SECRET": provider.client_secret,
    "AUTHENTIK_DISCOVERY_URL": "https://oidc.kreeper.cc/application/o/openstock/.well-known/openid-configuration",
    "AUTHENTIK_EXPECTED_ISSUER": "https://oidc.kreeper.cc/application/o/openstock/",
    "AUTHENTIK_ADMIN_GROUP": "authentik Admins",
    "AUTHENTIK_GROUPS_CLAIM": "groups",
    "CONSOLE_OPENSTOCK_URL": "https://console.kreeper.cc/openstock",
}
target = Path("/tmp/openstock-oidc.env")
fd = os.open(target, os.O_CREAT | os.O_TRUNC | os.O_WRONLY, 0o600)
with os.fdopen(fd, "w") as handle:
    handle.write("\n".join(f"{key}={value}" for key, value in credential_lines.items()) + "\n")
os.chmod(target, 0o600)
print(json.dumps({"application": SLUG, "provider_id": provider.pk, "created": created, "callbacks": CALLBACKS, "protected_configuration_unchanged": True, "admin_group_claim_verified": True}))
