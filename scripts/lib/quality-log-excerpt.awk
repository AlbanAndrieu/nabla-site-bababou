# Store only the last max lines after the first failing hook, bounded in memory.
# When no failed hook is present, exit nonzero so the caller can show a fallback.
# Redact sensitive diagnostics (same policy as nabla-site-alban): never print HTTP auth or secrets.
/\.\.\.Failed/ { found = 1 }
found {
    line = $0
    if (line ~ /(Authorization:|Set-Cookie:|Cookie:|password|token=)/) line = "[redacted sensitive diagnostic]"
    lines[count % max] = line
    count++
}
END {
    if (!found) exit 1
    start = count > max ? count - max : 0
    for (i = start; i < count; i++) print lines[i % max]
}
