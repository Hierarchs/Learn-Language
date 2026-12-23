"use strict";

// 32-unit sprites use the same palette at pickup, on the rack and in battle.
const GEAR_SHAPES = {
  blade: [
    ["#d1fff5","M9 19L24 4L30 2L28 8L13 23Z"],
    ["#5cbdb7","M11 21L30 2L28 8L13 23Z"],
    ["#21677d","M14 20L25 9L25 11L15 21Z"],
    ["#9c4255","M2 27L9 20L12 23L5 30H2Z"],
    ["#ffbd5c","M5 16H9V18H11V20H13V22H15V24H17V27H13V25H11V23H9V21H7V19H5ZM2 26H6V30H2Z"],
    ["#fff5be","M9 19H13V23H9ZM6 23H8V25H6Z"]
  ],
  fan: [
    ["#ffc37b","M2 10H5V7H10V5H22V7H27V10H30V16L17 28H15L2 16Z"],
    ["#d94d53","M2 13H5V10H10V8H22V10H27V13H30V16L25 21H7L2 16Z"],
    ["#ffe7a8","M7 14H11V12H15V14H12V16H7ZM18 11H21V9H24V12H21V14H18ZM17 17H24V19H17Z"],
    ["#601f43","M8 21H23L17 27H15Z"],
    ["#f99c55","M4 14L19 28L17 30L3 15ZM28 14L13 28L15 30L29 15ZM15 6H17V27H15Z"],
    ["#fff4bd","M14 24H18V27H14Z"]
  ],
  bow: [
    ["#6684b9","M4 3L29 28L28 29L3 4Z"],
    ["#daffff","M3 3H11V5H16V7H20V10H23V13H26V17H28V22H30V30H27V24H25V19H22V16H17V11H14V9H9V7H3Z"],
    ["#5fb9e9","M6 5H11V7H16V9H19V12H22V15H25V19H27V24H28V28H26V24H24V20H22V17H19V14H16V11H12V9H8V7H6Z"],
    ["#ffe598","M2 27L25 4L27 6L4 29ZM23 3H29V9H26V6H23Z"],
    ["#79d3d8","M3 22L8 17V23L14 23L9 28H3Z"],
    ["#ffac55","M15 12L19 16L22 13L18 9Z"]
  ],
  brush: [
    ["#ed904d","M10 18L25 3H29V7L14 22Z"],
    ["#ffedac","M10 18L25 3H28L12 20ZM16 12L20 16L17 19L13 15Z"],
    ["#a84740","M24 4L28 8L26 10L22 6Z"],
    ["#ffe6b5","M2 29L5 26V21L9 17H13L16 20V23L11 28H7Z"],
    ["#876d9e","M2 29L5 26V22L8 24H13L15 21V25L11 29Z"],
    ["#fff5cf","M8 3H10V6H13V8H10V11H8V8H5V6H8ZM24 19H26V22H29V24H26V27H24V24H21V22H24Z"]
  ],
  rabbit: [
    ["#fff1dc","M3 26V20L10 13L16 15L23 3H26L24 13L30 9V12L26 17L28 23L20 24L18 28H5ZM1 18H5V22H1Z"],
    ["#e29989","M17 16L24 5L22 14L29 11L24 17ZM4 26L10 19L17 27H4Z"],
    ["#ffc4a0","M10 13L16 15L19 23L10 19L4 25V19Z"],
    ["#792844","M22 18H24V20H22Z"],
    ["#ff695d","M15 18L20 23L18 25L13 20Z"]
  ],
  bell: [
    ["#ca7941","M8 24V21H5V13H7V10H11V7H21V10H25V13H27V21H24V24H21V26H11V24Z"],
    ["#ffce5d","M7 20V13H9V10H13V8H19V10H23V13H25V20H22V23H10V20Z"],
    ["#fff5b4","M9 16V13H12V11H17V13H13V16ZM18 17H24V19H18Z"],
    ["#7f3e48","M5 17H11V20H5ZM21 17H27V20H21ZM14 20H18V26H14ZM12 19H20V22H12Z"],
    ["#ff7157","M12 2H20V8H17V5H15V8H12ZM9 7H23V10H9ZM14 26H18V30H14Z"]
  ],
  cup: [
    ["#ffe1cb","M4 11H28V23H25V26H22V29H10V26H7V23H4Z"],
    ["#82bed8","M4 14H28V16H4ZM4 21H28V23H25V26H7V23H4ZM10 27H22V29H10Z"],
    ["#c2729c","M10 19H13V16H16V19H19V22H16V24H13V22H10Z"],
    ["#aedf9d","M6 10H26V13H6Z"],
    ["#ffd587","M7 9V5H9V2H11V6H9V9ZM15 7V4H17V1H19V5H17V7ZM22 9V6H24V3H26V7H24V9Z"]
  ],
  ticket: [
    ["#ffdf9f","M2 8H30V14H27V18H30V24H2V18H5V14H2Z"],
    ["#5d9cd0","M5 9H27V13H25V19H27V23H5V19H7V13H5Z"],
    ["#25467c","M8 11H18V21H8ZM20 11H22V13H20ZM20 15H22V17H20ZM20 19H22V21H20Z"],
    ["#fff2a7","M13 11L15 14H18L15 17L16 20L13 18L10 20L11 17L8 14H11Z"]
  ]
};
function gearIcon(key) {
  return `<svg aria-hidden="true" class="gearIcon" viewBox="0 0 32 32" shape-rendering="crispEdges">
    ${GEAR_SHAPES[key].map(([fill,d])=>`<path fill="${fill}" d="${d}"/>`).join("")}</svg>`;
}

// Half sprites reflected around the vertical centerline by trailScene.
const HUNT_MASKS = [
  [" #      "," *#   ##"," *o#####"," #**oo**"," #*ooo##"," *o+#oo#"," #o##oo#"," ##ooo#o"," *#####o"," #**###*","*##*o*##","*#*##*oo","##*###**","  #*####","   #oo#*","    oo# "],
  ["     ++ "," *  *oo*","  **####"," o###**#"," *#oo###"," #*o+o##","  ######","**o#*oo*","o###****","o#  ##o#","  *o####","  o##  #"," ##  #*#"," o# **o#","  o*o #*","    + # "],
  [" #      "," *#     "," *o#   #"," *+o####"," *+*###*"," #*##*#o"," ###**##","**#oo##*"," #*##o#*"," ***##*o"," #*#*oo#"," *#**oo#"," #**##oo","  ##***#","    *##*","      *#"]
];
