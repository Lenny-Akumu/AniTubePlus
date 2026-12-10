# Нотатки для рецензентів

Вставляти в поле «Notes to reviewer» (AMO) / «Test instructions» (Chrome Web Store).

> The extension only runs on anitube.in.ua (Ukrainian anime site, content script + CSS). No remote code, no network requests to developer servers, no analytics. The package contains no executables and no minified or generated code: the Firefox build is a plain copy of `src/` plus the manifest.
>
> The optional "Discord status" feature talks to a local companion program ("bridge") via Native Messaging (`anitube_plus.bridge`) or `127.0.0.1:6473`. The bridge is NOT part of the package: it is a separate open-source Python script downloaded by the user from GitHub Releases (https://github.com/Lenny-Akumu/AniTubePlus/releases). Without it the rest of the extension works normally, and reviewers do not need it.
>
> Update notification: the background script fetches the latest release tag from the public GitHub API every 6 hours (user can disable it in the popup) and shows a badge dot when a newer version exists. It never downloads or runs code; actual updates come from the store.
>
> `<all_urls>` is an optional permission, requested only when the user presses "Allow" in the Discord tab, to read playback position from player iframes embedded on anitube.in.ua.
>
> Build (Firefox): `python3 build.py --store` → `dist/AniTube-plus-<version>-firefox.zip`. Source: https://github.com/Lenny-Akumu/AniTubePlus. UI language is Ukrainian only.
