#!/bin/sh
# Build dist/shrikant-hindi-paste-converter-<version>.zip for WordPress.org.
#   sh bin/build-zip.sh
# Rebuilds the .pot first, then leaves out everything only used for development
# (tests, translation sources, WordPress.org page images, plan files).
set -e
cd "$(dirname "$0")/.."
SLUG=shrikant-hindi-paste-converter
python3 bin/i18n/build.py >/dev/null
VERSION=$(sed -n 's/^ \* Version: *//p' "$SLUG.php")
STABLE=$(sed -n 's/^Stable tag: *//p' readme.txt)
if [ "$VERSION" != "$STABLE" ]; then
	echo "Version $VERSION in $SLUG.php but Stable tag $STABLE in readme.txt" >&2
	exit 1
fi
TMP=$(mktemp -d)
mkdir -p dist "$TMP/$SLUG"
rsync -a \
	--exclude .git --exclude .gitignore --exclude .DS_Store \
	--exclude PLAN.md --exclude README.md --exclude WPORG-REVIEW-CHECKLIST.md \
	--exclude bin --exclude dist --exclude tests --exclude wporg-assets --exclude node_modules \
	./ "$TMP/$SLUG/"
rm -f "dist/$SLUG-$VERSION.zip"
(cd "$TMP" && zip -qrX "$OLDPWD/dist/$SLUG-$VERSION.zip" "$SLUG")
rm -rf "$TMP"
echo "dist/$SLUG-$VERSION.zip"
unzip -l "dist/$SLUG-$VERSION.zip" | tail -1
