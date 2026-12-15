'use strict';
/* What of her wardrobe is held back for now, in ONE place for the app's page (dock.js) and the floating page
   (float.html). Two things, each with its own line here, each taken out by itself.

   1. KAZE_NOT_YET: items whose keys are switched off in the dock (with the dock's line saying so) and which are not
      put on her from a kept choice.
      EMPTY since the mend of dee9bdd (viewer/current, 21 Nov 2026): the ski mask and the beanie are back. Until then
      it held ['mask', 'beanie']: in her painted look her body could not draw them (its shader failed, "Too many
      attributes (paintW)", and she turned into a dark silhouette). The mechanism stays: an item named here is held
      back again, in both pages.

   2. KAZE_OWN_CHOICE: whether she may dress herself now and then ("Her own choice" in the dock; kaze.dress). While
      false she never dresses herself, in the app's page or floating, and the dock's switch is off and switched off
      with its line.
      Why: off until her clothes are restyled for the painted look (Kaze main's word, "O4").
      When they are: set it to true (or take the line out: anything but false lets her). The switch then shows his
      kept choice again.

   (21 Nov 2026) */
window.KAZE_NOT_YET = [];
window.KAZE_OWN_CHOICE = true;      // (since O4, viewer/current 26af607: her clothes are restyled for the painted look; the switch is his to turn on, and it starts off: dock.js state.own, Kaze main 21 Nov)
