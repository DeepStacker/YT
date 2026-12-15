"""Connect to Google's APIs over IPv4 first (imported by youtube.py and blog.py for its side effect).

Why (2026-11-26): the Mac resolves Google hosts to IPv6 first, and when the IPv6 route stalls, httplib2 (under
google-api-python-client) re-raises the first connect timeout instead of trying the next address, so every upload,
reschedule and analytics call failed with TimeoutError while IPv4 (and curl, which falls back) worked. Ordering the
resolved addresses IPv4-first keeps IPv6 as the fallback rather than removing it.
"""
import socket

_getaddrinfo = socket.getaddrinfo


def _ipv4_first(*args, **kwargs):
    return sorted(_getaddrinfo(*args, **kwargs), key=lambda a: a[0] != socket.AF_INET)


if getattr(socket.getaddrinfo, '__name__', '') != '_ipv4_first':   # imported twice: wrap once
    socket.getaddrinfo = _ipv4_first
