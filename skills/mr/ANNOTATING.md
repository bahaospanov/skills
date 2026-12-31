# Annotating a shot

One call per shot crops it, outlines the change, numbers the markers and puts the band of notes on top. Coordinates are pixels of the cropped shot; an iPhone 17 screenshot is 1206 px wide, three pixels per point.

```zsh
# annotate <out> <shot> <crop WxH+X+Y> <before|after> <title> <outlines "x0,y0 x1,y1;…"> <markers "x,y;…"> <note>…
# ANNOTATE_BAND=<px> pads the band of title and notes to that height.
annotate() {
  local out=$1 shot=$2 crop=$3 side=$4 title=$5 outlines=$6 markers=$7; shift 7
  local font=${ANNOTATE_FONT:-/System/Library/Fonts/Supplemental/Arial Unicode.ttf}
  local bold=${ANNOTATE_BOLD:-/System/Library/Fonts/Supplemental/Arial Bold.ttf}
  local width=${crop%%x*} color='#0a84ff' dash='' band=()
  [[ $side == before ]] && color='#e5484d' dash='stroke-dasharray 24 12 '
  [[ -n $ANNOTATE_BAND ]] && band=(-gravity North -extent ${width}x$ANNOTATE_BAND +gravity)
  local args=(-crop $crop +repage -fill none -stroke $color -strokewidth 8) n=1 x y outline marker
  for outline in ${(s:;:)outlines}; do args+=(-draw "${dash}rectangle $outline"); done
  for marker in ${(s:;:)markers}; do
    x=${marker%,*} y=${marker#*,}
    args+=(-stroke white -strokewidth 4 -fill $color -draw "circle $x,$y $((x + 30)),$y"
           -stroke none -fill white -font $bold -pointsize 40 -annotate +$((x - 11))+$((y + 14)) $((n++)))
  done
  local notes=() i=1 note; for note in "$@"; do notes+=("$((i++))  $note"); done
  magick \( \( -background white -fill $color -font $bold -pointsize 46 label:$title -bordercolor white -border 30x16 \) \
            \( -background white -fill '#1c1c1e' -font $font -pointsize 36 -size $((width - 80))x caption:${(F)notes} \
               -bordercolor white -border 40x10 \) \
            -gravity West -background white -extent ${width}x -append +gravity $band \) \
         \( $shot $args \) -append +repage $out
}
```

- The note font must cover the page's script: Arial Unicode reads Cyrillic and most others. Override it with `ANNOTATE_FONT`.
- Number the markers in the order the notes run, and place each beside the element its note names, in free space.
- Changes far apart on one page are joined first, then annotated as one shot. The line between the parts takes a colour the page doesn't have there: `magick \( raw.png -crop 1206x400+0+200 +repage -background white -gravity South -splice 0x16 \) \( raw.png -crop 1206x320+0+4100 +repage \) -append joined.png`.
- Before uploading, check each row side by side at half size, where a marker over a label or a note that wraps badly shows: `magick before.png after.png +append -resize 50% pair.png`.

An after shot from a Family-orbit change:

```zsh
annotate kairat-after.png raw-after.png 1206x1300+0+700 after "AFTER · this branch: the ex kind" \
  "500,180 1200,1150" "700,1060;1130,250" \
  "The ex-wives sit in the paler, dashed part of his pill; his wife stays in the solid part." \
  "Each wife has her own line to her children."
```

## A storyboard row

A row's frames start level and end level: every band as tall as the row's tallest, every frame as tall as its tallest. Draw the row once, take its tallest band, draw it again with that band, then pad each frame at the bottom:

```zsh
# tallest_band <frame.png:cropHeight>…
tallest_band() {
  local max=0 pair h
  for pair in "$@"; do h=$(( $(magick identify -format %h ${pair%:*}) - ${pair#*:} )); (( h > max )) && max=$h; done
  echo $max
}
# level_row <frame.png>…
level_row() {
  local h=0 f
  for f in "$@"; do (( $(magick identify -format %h $f) > h )) && h=$(magick identify -format %h $f); done
  for f in "$@"; do magick $f -background white -gravity North -extent "$(magick identify -format %w $f)x$h" $f; done
}
```

With `draw_row` holding the row's `annotate` calls (`BEFORE · main`, `AFTER 1 · typed`, `AFTER 2 · saved`):

```zsh
unset ANNOTATE_BAND; draw_row
ANNOTATE_BAND=$(tallest_band before.png:1560 typed.png:1610 saved.png:1652) draw_row
level_row before.png typed.png saved.png
```

## A figure

`panel` cuts one area, `differs` measures two whole outputs against each other, `figure_row` sets panels side by side, and `figure` stacks the rows under the title and note:

```zsh
# panel <out> <picture> <crop WxH+X+Y> <zoom %> [magick option]…
panel() { local out=$1 in=$2 crop=$3 zoom=$4; shift 4; magick $in "$@" -crop $crop +repage -filter point -resize $zoom $out; }
# differs <picture> <picture> [magick option]…: for two of one size, the share of pixels, 0 to 1,
# with any channel, transparency included, off by more than 1% of its range
differs() {
  local a=$1 b=$2 stack=(-colorspace sRGB -alpha set -channel RGBA -separate +channel -append); shift 2
  magick \( $a "$@" $stack \) \( $b "$@" $stack \) -compose difference -composite \
    -crop 1x4@ +repage -evaluate-sequence max -threshold 1% -format '%[fx:mean]\n' info:
}
# figure_row <out> <row title> {<reference|before|after> <caption> <panel.png>}…
figure_row() {
  local out=$1 title=$2 side caption panel color frame cells=(); shift 2
  local bold=${ANNOTATE_BOLD:-/System/Library/Fonts/Supplemental/Arial Bold.ttf}
  for side caption panel in "$@"; do
    color='#1c1c1e' frame=white
    [[ $side == before ]] && color='#e5484d' frame=$color
    [[ $side == after ]] && color='#0a84ff' frame=$color
    cells+=(\( \( -background white -fill $color -font $bold -pointsize 26 label:$caption -bordercolor white -border 0x8 \)
               \( $panel -bordercolor $frame -border 6 \) -gravity West -append -bordercolor white -border 7x0 \))
  done
  magick \( -background white -fill '#1c1c1e' -font $bold -pointsize 28 label:$title -bordercolor white -border 7x10 \) \
         \( $cells -gravity North +append \) -gravity West -append +repage $out
}
# figure <out> <title> <note> <row.png>…
figure() {
  local out=$1 title=$2 note=$3 width=0 row w; shift 3
  local font=${ANNOTATE_FONT:-/System/Library/Fonts/Supplemental/Arial Unicode.ttf}
  local bold=${ANNOTATE_BOLD:-/System/Library/Fonts/Supplemental/Arial Bold.ttf}
  for row in "$@"; do w=$(magick identify -format %w $row); (( w > width )) && width=$w; done
  magick -background white \( -fill '#1c1c1e' -font $bold -pointsize 36 -size $((width - 14))x caption:$title \) \
         \( -fill '#3a3a3c' -font $font -pointsize 26 -size $((width - 14))x caption:$note \) \
         -bordercolor white -border 7x6 "$@" -gravity West -append -border 24 +repage $out
}
```

- An output that is no picture, or that ImageMagick can't read, is rendered to a PNG first, both sides by the same tool: its usual viewer, or the project's own.
- A reader may convert what it opens (transparency, colour profile, rotation, bit depth) and so hide part of the change or invent one, in a figure that still looks right. Before drawing, read a few values where the change is with both ImageMagick and the project's own library, on each side. Where they disagree, find which returns what the file stores, and take the panels and the number from that one. Options passed to `panel` and `differs` apply as the picture opens, such as `-auto-orient` for a photo stored sideways.
- Panels about 560 px wide read well three across, 860 px two across.

A row of two, from an invoice whose long item names ran into the price:

```zsh
crop=430x200+60+320
panel before-cut.png before.png $crop 200%
panel after-cut.png after.png $crop 200%
figure_row page.png "The item table, page 1 (at 2x)" \
  before "BEFORE · main" before-cut.png  after "AFTER · this branch" after-cut.png
figure figure.png "Invoice PDF · an order of 12 items" \
  "A long item name prints over its price, so the customer can't read what they paid. It happens on 4 of the 12 lines; on this branch on none." \
  page.png
```
