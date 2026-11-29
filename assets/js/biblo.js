/* HARLEY: Biblo, the owl who keeps the library, drawn live on a canvas.

   He is the site's own owl: the logo head as path data (OWL: the silhouette, the black shapes, the two lenses),
   with the lids, the seated body and the G-pen stroke ported from Ty's scrapped explainer film
   (behavior-latent-library/docs/harley_explainer_video/op_version: owl_paths.js; owlEye and owlHead from
   op_util.js; odaOwlBody from op_oda_owl.js; the pen from op_ink.js and op_manga.js). Only the owl is ported.
   He is recoloured to the book: dark sepia for the black shapes, parchment for the pale ones (biblo.css sets the
   two inks for the leaves and for the dark title pages).

   He appears in three ways, and says nothing:
   - seated, large, behind a desk with the open Harley: the opener that draws the `library` scene. mural.js leaves
     a slot (svg rect.m-biblo) in the scene and he is drawn into it;
   - asleep, small, beside the tree on the last opener (`tree` scene, the same kind of slot), the book closed;
   - as the guide, in two pinned chapters: the owl library (the rings of all the sets) and the first world (the
     wall of books). His head leans in from the edge of the page as the reader scrolls into the chapter's first
     step, stays and looks at the figure while that step holds, and withdraws as the reader scrolls on toward the
     second; how far in he is follows the scroll alone, so scrolling back brings him back, and every pass plays it
     again. While he is in he blinks, tips his head now and then and his eyes follow the hand a little. His place is
     measured clear of the words; if there is no room he does not come. (Not in the verses, which follow his own
     title page, nor beside the long glosses of the later chapters, where there is no room that would not crowd the
     words.)
   With reduced motion, and on a narrow screen, he is drawn but holds still (the guide still follows the scroll,
   without easing; on a narrow screen, where nothing is pinned, he stays away). */
(function () {
  'use strict';
  var OWL = {"w": 1034, "h": 836, "sil": "M-8.0 -397.0C-15.3 -395.8 -21.4 -393.6 -27.1 -389.9C-31.7 -387.0 -40.7 -378.2 -42.6 -374.7C-43.5 -373.1 -44.2 -373.3 -50.1 -377.3C-59.1 -383.3 -66.4 -385.5 -77.5 -385.5C-85.7 -385.5 -87.2 -385.2 -93.3 -382.2C-100.0 -378.9 -106.9 -372.0 -108.5 -366.9C-109.0 -365.5 -109.7 -365.1 -110.8 -365.6C-119.6 -369.3 -131.7 -370.0 -140.8 -367.2C-151.4 -363.8 -158.9 -357.3 -163.4 -347.1C-164.5 -344.8 -165.8 -343.1 -166.4 -343.4C-178.9 -349.0 -180.6 -349.4 -189.5 -349.4C-199.0 -349.3 -206.6 -347.2 -214.0 -342.5C-219.0 -339.4 -226.2 -331.2 -228.4 -326.4L-230.2 -322.3L-242.3 -322.3C-252.2 -322.3 -255.8 -321.9 -261.5 -320.1C-270.2 -317.3 -279.9 -311.1 -284.9 -305.2L-288.8 -300.7L-294.1 -302.4C-303.2 -305.3 -321.0 -314.4 -332.0 -321.7C-345.9 -330.9 -355.1 -338.4 -369.2 -351.7C-376.7 -358.9 -382.1 -363.2 -384.5 -364.0C-393.2 -366.9 -403.3 -362.5 -407.6 -354.1C-411.0 -347.3 -412.3 -338.8 -412.2 -323.9L-412.1 -310.2L-426.3 -309.8C-442.4 -309.2 -452.2 -306.7 -460.2 -301.2C-466.1 -297.1 -470.0 -289.7 -470.0 -282.5C-470.0 -271.3 -463.9 -256.0 -456.2 -247.8C-452.3 -243.6 -452.0 -243.0 -453.6 -242.4C-470.7 -236.4 -478.2 -232.4 -486.1 -225.2C-496.5 -215.7 -499.1 -205.4 -493.6 -195.3C-492.0 -192.4 -489.8 -189.2 -488.6 -188.1C-486.5 -186.2 -475.8 -179.4 -473.6 -178.7C-473.0 -178.5 -475.2 -175.4 -478.4 -171.9C-489.9 -159.5 -496.0 -147.5 -496.0 -137.2C-496.0 -129.6 -493.6 -125.2 -487.9 -122.2C-479.9 -117.9 -467.7 -120.3 -447.1 -130.1C-437.6 -134.6 -436.8 -134.8 -437.3 -132.7C-437.7 -131.5 -438.4 -127.2 -439.1 -123.2C-441.9 -106.3 -433.6 -88.5 -424.6 -92.0C-423.2 -92.5 -422.0 -92.8 -422.0 -92.5C-422.0 -92.3 -423.3 -88.6 -424.9 -84.2C-429.1 -72.8 -433.7 -53.5 -435.6 -39.0C-437.6 -23.8 -437.0 9.3 -434.6 24.0C-426.8 70.6 -408.1 110.6 -378.7 144.1C-368.5 155.7 -352.2 170.3 -341.2 177.8C-335.5 181.7 -333.0 183.9 -333.4 185.0C-333.6 185.8 -335.1 189.4 -336.7 193.0C-339.2 198.9 -339.5 200.6 -339.5 211.5C-339.5 222.6 -339.3 224.0 -336.6 229.7C-333.1 237.3 -325.7 244.6 -317.2 248.9C-310.1 252.5 -301.3 255.0 -295.8 255.0C-292.5 255.0 -292.0 255.3 -291.4 257.8C-287.2 277.2 -274.8 289.4 -255.0 293.6C-248.3 295.0 -239.3 295.1 -229.7 293.7C-228.3 293.6 -227.2 295.2 -224.9 300.5C-221.0 309.9 -213.4 319.7 -206.2 324.8C-191.2 335.3 -174.7 337.3 -155.0 330.8C-150.5 329.3 -148.5 329.0 -148.2 329.9C-147.0 333.4 -139.1 343.6 -133.5 348.9C-123.4 358.3 -109.4 364.0 -96.6 364.0C-90.4 364.0 -79.7 361.4 -73.8 358.6L-68.5 356.0L-66.0 359.2C-53.8 374.9 -43.5 383.9 -30.6 390.1C-9.8 400.2 13.8 399.0 34.2 386.9C42.6 382.0 56.2 369.3 61.6 361.4C64.1 357.7 65.9 356.0 67.0 356.4C67.8 356.6 71.3 358.0 74.7 359.5C95.1 368.0 117.4 363.3 133.8 347.2C137.5 343.5 142.3 337.7 144.4 334.3L148.2 328.1L151.2 329.6C155.9 332.0 166.7 334.0 175.6 334.0C196.2 334.0 212.6 323.0 222.7 302.3L227.2 293.0L231.3 293.8C239.6 295.2 253.1 294.5 260.3 292.1C268.5 289.3 277.4 283.0 282.4 276.2C286.1 271.0 290.0 261.8 290.0 258.0C290.0 255.6 290.0 255.6 300.0 254.1C316.0 251.6 331.3 240.8 335.8 228.7C340.1 217.3 339.5 203.2 334.3 190.1C331.8 183.8 331.8 183.6 333.6 182.3C348.2 171.9 354.7 166.5 366.6 154.6C386.5 134.7 398.6 117.9 411.3 92.5C426.4 62.1 434.3 30.7 435.7 -4.5C436.7 -30.6 433.7 -53.2 426.0 -78.8C423.8 -86.0 422.0 -92.2 422.0 -92.4C422.0 -92.6 423.3 -92.3 424.9 -91.7C428.9 -90.2 432.2 -92.5 435.7 -99.3C438.3 -104.1 438.5 -105.4 438.5 -116.0C438.5 -122.3 438.1 -129.2 437.7 -131.2L436.9 -134.9L444.2 -131.3C472.3 -117.7 487.5 -116.6 493.8 -127.9C499.7 -138.4 493.9 -155.2 478.5 -171.8C475.3 -175.2 472.9 -178.2 473.1 -178.4C473.3 -178.6 475.9 -180.0 478.8 -181.6C492.6 -188.9 498.8 -200.4 495.4 -212.0C492.3 -222.6 475.8 -235.4 458.5 -240.6C455.2 -241.6 452.3 -242.5 452.1 -242.7C451.9 -242.8 453.7 -245.1 456.0 -247.7C464.4 -257.1 470.9 -275.7 469.5 -286.2C469.1 -288.8 467.6 -292.9 466.0 -295.3C460.4 -304.1 443.0 -310.0 422.5 -310.0L412.0 -310.0L412.0 -323.7C412.0 -339.4 410.8 -347.6 407.6 -354.0C403.3 -362.5 393.2 -366.9 384.5 -364.0C382.1 -363.2 376.6 -358.8 368.6 -351.2C362.0 -344.8 353.1 -336.9 349.0 -333.6C332.4 -320.4 310.5 -307.8 295.6 -302.9L289.0 -300.7L285.0 -305.3C279.5 -311.5 271.8 -316.4 262.4 -319.6C255.5 -322.0 253.0 -322.4 242.3 -322.4L230.2 -322.3L227.9 -327.3C225.2 -333.0 216.2 -341.8 209.8 -344.8C207.4 -346.0 202.6 -347.7 199.0 -348.6C188.9 -351.2 180.9 -349.9 166.4 -343.4C165.8 -343.1 164.5 -344.8 163.4 -347.1C158.8 -357.4 150.7 -364.4 139.6 -367.6C132.4 -369.6 119.6 -369.1 113.5 -366.6C111.3 -365.7 109.4 -365.3 109.2 -365.8C108.0 -369.4 102.3 -376.5 98.3 -379.4C85.5 -388.7 65.9 -387.9 50.1 -377.2C44.5 -373.5 43.5 -373.1 42.7 -374.5C40.1 -379.2 32.1 -387.0 26.1 -390.8C18.0 -395.9 2.8 -398.6 -8.0 -397.0Z", "ink": "M-8.0 -397.0C-15.3 -395.8 -21.4 -393.6 -27.1 -389.9C-31.7 -387.0 -40.7 -378.2 -42.6 -374.7C-43.5 -373.1 -44.2 -373.3 -50.1 -377.3C-59.1 -383.3 -66.4 -385.5 -77.5 -385.5C-85.7 -385.5 -87.2 -385.2 -93.3 -382.2C-100.0 -378.9 -106.9 -372.0 -108.5 -366.9C-109.0 -365.5 -109.7 -365.1 -110.8 -365.6C-119.6 -369.3 -131.7 -370.0 -140.8 -367.2C-151.4 -363.8 -158.9 -357.3 -163.4 -347.1C-164.5 -344.8 -165.8 -343.1 -166.4 -343.4C-178.9 -349.0 -180.6 -349.4 -189.5 -349.4C-199.0 -349.3 -206.6 -347.2 -214.0 -342.5C-219.0 -339.4 -226.2 -331.2 -228.4 -326.4L-230.2 -322.3L-242.3 -322.3C-252.2 -322.3 -255.8 -321.9 -261.5 -320.1C-270.2 -317.3 -279.9 -311.1 -284.9 -305.2L-288.8 -300.7L-294.1 -302.4C-303.2 -305.3 -321.0 -314.4 -332.0 -321.7C-345.9 -330.9 -355.1 -338.4 -369.2 -351.7C-376.7 -358.9 -382.1 -363.2 -384.5 -364.0C-393.2 -366.9 -403.3 -362.5 -407.6 -354.1C-411.0 -347.3 -412.3 -338.8 -412.2 -323.9L-412.1 -310.2L-426.3 -309.8C-442.4 -309.2 -452.2 -306.7 -460.2 -301.2C-466.1 -297.1 -470.0 -289.7 -470.0 -282.5C-470.0 -271.3 -463.9 -256.0 -456.2 -247.8C-452.3 -243.6 -452.0 -243.0 -453.6 -242.4C-470.7 -236.4 -478.2 -232.4 -486.1 -225.2C-496.5 -215.7 -499.1 -205.4 -493.6 -195.3C-492.0 -192.4 -489.8 -189.2 -488.6 -188.1C-486.5 -186.2 -475.8 -179.4 -473.6 -178.7C-473.0 -178.5 -475.2 -175.4 -478.4 -171.9C-489.9 -159.5 -496.0 -147.5 -496.0 -137.2C-496.0 -129.6 -493.6 -125.2 -487.9 -122.2C-479.9 -117.9 -467.7 -120.3 -447.1 -130.1C-437.6 -134.6 -436.8 -134.8 -437.3 -132.7C-437.7 -131.5 -438.4 -127.2 -439.1 -123.2C-441.9 -106.3 -433.6 -88.5 -424.6 -92.0C-423.2 -92.5 -422.0 -92.8 -422.0 -92.5C-422.0 -92.3 -423.3 -88.6 -424.9 -84.2C-429.1 -72.8 -433.7 -53.5 -435.6 -39.0C-437.6 -23.8 -437.0 9.3 -434.6 24.0C-426.8 70.6 -408.1 110.6 -378.7 144.1C-368.5 155.7 -352.2 170.3 -341.2 177.8C-335.5 181.7 -333.0 183.9 -333.4 185.0C-333.6 185.8 -335.1 189.4 -336.7 193.0C-339.2 198.9 -339.5 200.6 -339.5 211.5C-339.5 222.6 -339.3 224.0 -336.6 229.7C-333.1 237.3 -325.7 244.6 -317.2 248.9C-310.1 252.5 -301.3 255.0 -295.8 255.0C-292.5 255.0 -292.0 255.3 -291.4 257.8C-287.2 277.2 -274.8 289.4 -255.0 293.6C-248.3 295.0 -239.3 295.1 -229.7 293.7C-228.3 293.6 -227.2 295.2 -224.9 300.5C-221.0 309.9 -213.4 319.7 -206.2 324.8C-191.2 335.3 -174.7 337.3 -155.0 330.8C-150.5 329.3 -148.5 329.0 -148.2 329.9C-147.0 333.4 -139.1 343.6 -133.5 348.9C-123.4 358.3 -109.4 364.0 -96.6 364.0C-90.4 364.0 -79.7 361.4 -73.8 358.6L-68.5 356.0L-66.0 359.2C-53.8 374.9 -43.5 383.9 -30.6 390.1C-9.8 400.2 13.8 399.0 34.2 386.9C42.6 382.0 56.2 369.3 61.6 361.4C64.1 357.7 65.9 356.0 67.0 356.4C67.8 356.6 71.3 358.0 74.7 359.5C95.1 368.0 117.4 363.3 133.8 347.2C137.5 343.5 142.3 337.7 144.4 334.3L148.2 328.1L151.2 329.6C155.9 332.0 166.7 334.0 175.6 334.0C196.2 334.0 212.6 323.0 222.7 302.3L227.2 293.0L231.3 293.8C239.6 295.2 253.1 294.5 260.3 292.1C268.5 289.3 277.4 283.0 282.4 276.2C286.1 271.0 290.0 261.8 290.0 258.0C290.0 255.6 290.0 255.6 300.0 254.1C316.0 251.6 331.3 240.8 335.8 228.7C340.1 217.3 339.5 203.2 334.3 190.1C331.8 183.8 331.8 183.6 333.6 182.3C348.2 171.9 354.7 166.5 366.6 154.6C386.5 134.7 398.6 117.9 411.3 92.5C426.4 62.1 434.3 30.7 435.7 -4.5C436.7 -30.6 433.7 -53.2 426.0 -78.8C423.8 -86.0 422.0 -92.2 422.0 -92.4C422.0 -92.6 423.3 -92.3 424.9 -91.7C428.9 -90.2 432.2 -92.5 435.7 -99.3C438.3 -104.1 438.5 -105.4 438.5 -116.0C438.5 -122.3 438.1 -129.2 437.7 -131.2L436.9 -134.9L444.2 -131.3C472.3 -117.7 487.5 -116.6 493.8 -127.9C499.7 -138.4 493.9 -155.2 478.5 -171.8C475.3 -175.2 472.9 -178.2 473.1 -178.4C473.3 -178.6 475.9 -180.0 478.8 -181.6C492.6 -188.9 498.8 -200.4 495.4 -212.0C492.3 -222.6 475.8 -235.4 458.5 -240.6C455.2 -241.6 452.3 -242.5 452.1 -242.7C451.9 -242.8 453.7 -245.1 456.0 -247.7C464.4 -257.1 470.9 -275.7 469.5 -286.2C469.1 -288.8 467.6 -292.9 466.0 -295.3C460.4 -304.1 443.0 -310.0 422.5 -310.0L412.0 -310.0L412.0 -323.7C412.0 -339.4 410.8 -347.6 407.6 -354.0C403.3 -362.5 393.2 -366.9 384.5 -364.0C382.1 -363.2 376.6 -358.8 368.6 -351.2C362.0 -344.8 353.1 -336.9 349.0 -333.6C332.4 -320.4 310.5 -307.8 295.6 -302.9L289.0 -300.7L285.0 -305.3C279.5 -311.5 271.8 -316.4 262.4 -319.6C255.5 -322.0 253.0 -322.4 242.3 -322.4L230.2 -322.3L227.9 -327.3C225.2 -333.0 216.2 -341.8 209.8 -344.8C207.4 -346.0 202.6 -347.7 199.0 -348.6C188.9 -351.2 180.9 -349.9 166.4 -343.4C165.8 -343.1 164.5 -344.8 163.4 -347.1C158.8 -357.4 150.7 -364.4 139.6 -367.6C132.4 -369.6 119.6 -369.1 113.5 -366.6C111.3 -365.7 109.4 -365.3 109.2 -365.8C108.0 -369.4 102.3 -376.5 98.3 -379.4C85.5 -388.7 65.9 -387.9 50.1 -377.2C44.5 -373.5 43.5 -373.1 42.7 -374.5C40.1 -379.2 32.1 -387.0 26.1 -390.8C18.0 -395.9 2.8 -398.6 -8.0 -397.0ZM-248.5 -283.0C-241.9 -281.4 -224.4 -277.5 -209.6 -274.5C-170.6 -266.5 -157.9 -263.1 -140.4 -256.0C-93.7 -237.0 -53.4 -200.1 -30.7 -155.8C-19.5 -134.0 -11.8 -103.3 -15.0 -93.6C-15.6 -91.6 -16.5 -90.0 -16.8 -90.0C-17.2 -90.0 -18.6 -93.0 -19.9 -96.8C-43.1 -162.2 -90.1 -214.7 -151.8 -244.3C-168.4 -252.2 -181.8 -256.9 -208.9 -264.1C-221.3 -267.4 -235.8 -271.9 -241.0 -274.1C-253.3 -279.2 -269.6 -288.8 -262.2 -286.6C-261.3 -286.3 -255.1 -284.7 -248.5 -283.0ZM262.5 -285.4C258.3 -282.3 239.2 -273.2 231.5 -270.7C227.1 -269.2 215.9 -266.1 206.5 -263.6C186.6 -258.4 173.1 -253.8 160.3 -248.1C102.9 -222.7 50.7 -166.4 21.0 -98.0C19.2 -93.9 17.6 -90.3 17.3 -90.0C16.1 -88.7 15.0 -93.3 15.0 -99.5C15.0 -121.3 31.0 -156.8 53.8 -185.5C62.3 -196.2 85.4 -218.7 96.3 -226.9C115.7 -241.4 131.3 -250.2 153.2 -258.9C173.8 -267.1 185.9 -270.3 223.5 -277.9C237.2 -280.7 251.6 -283.9 255.5 -284.9C264.1 -287.3 265.0 -287.3 262.5 -285.4ZM-388.2 -272.5C-345.1 -267.1 -307.7 -255.1 -280.2 -237.9C-274.5 -234.4 -262.2 -225.8 -252.9 -218.8C-243.6 -211.7 -235.8 -206.0 -235.6 -206.0C-235.4 -206.0 -236.1 -209.0 -237.1 -212.7C-241.4 -228.2 -238.3 -233.1 -226.5 -229.9C-211.9 -225.9 -193.9 -214.6 -177.9 -199.2C-171.7 -193.3 -166.5 -189.0 -166.3 -189.7C-166.0 -190.4 -164.9 -192.1 -163.8 -193.6C-161.9 -195.9 -161.2 -196.2 -156.9 -195.8C-141.1 -194.2 -108.0 -169.5 -86.8 -143.4C-69.3 -121.9 -50.7 -88.0 -40.0 -58.3L-37.8 -52.2L-32.1 -55.5C-13.7 -66.3 7.2 -66.6 27.0 -56.4C31.6 -54.0 35.5 -52.2 35.5 -52.3C35.6 -52.4 37.4 -56.8 39.5 -62.0C60.4 -114.0 94.6 -159.8 130.2 -183.7C149.7 -196.7 161.2 -199.2 165.3 -191.5L166.5 -189.0L175.4 -197.5C187.6 -209.3 199.7 -218.1 211.5 -224.0C222.0 -229.2 230.4 -231.6 234.6 -230.6C239.3 -229.4 240.1 -221.1 236.5 -210.9C235.6 -208.6 235.2 -206.5 235.4 -206.2C235.7 -206.0 238.1 -207.5 240.7 -209.7C248.4 -216.1 274.4 -234.6 282.2 -239.1C310.0 -255.3 344.0 -266.2 385.5 -272.0C400.9 -274.1 429.5 -275.8 432.4 -274.7C436.6 -273.1 419.8 -254.4 407.5 -247.0C404.3 -245.1 397.0 -241.7 391.3 -239.4L380.9 -235.3L390.5 -230.7C403.1 -224.6 413.0 -218.1 420.2 -211.2C435.3 -196.8 432.9 -193.5 407.5 -193.5C399.2 -193.5 386.2 -193.9 378.5 -194.4L364.5 -195.2L379.9 -184.2C404.2 -166.9 413.4 -156.6 418.7 -141.1C421.2 -133.8 421.7 -126.3 419.7 -123.7C417.8 -121.1 413.3 -122.8 390.0 -134.6C370.1 -144.6 359.0 -149.6 359.0 -148.4C359.0 -148.1 362.9 -143.7 367.6 -138.7C372.4 -133.6 379.0 -125.8 382.4 -121.3C417.1 -75.1 424.7 -2.9 401.4 59.7C383.0 109.3 345.0 152.9 301.0 175.0C297.4 176.8 294.3 178.4 294.1 178.6C293.9 178.8 296.7 181.7 300.3 185.0C309.2 193.2 313.4 201.4 313.4 210.9C313.4 218.7 311.7 222.6 306.3 226.7C302.9 229.3 302.0 229.5 294.1 229.4C286.0 229.4 281.4 228.3 269.9 223.6C268.6 223.0 268.2 224.9 267.3 237.3C266.6 245.2 265.5 253.5 264.7 255.8C258.0 275.0 240.2 276.8 216.1 260.6C213.1 258.6 210.6 257.1 210.5 257.2C210.4 257.4 209.7 261.8 209.0 267.0C205.3 295.5 193.0 312.0 175.8 312.0C166.2 312.0 154.2 304.8 143.4 292.4L137.5 285.7L136.4 292.7C133.7 308.5 127.3 321.7 117.9 330.4C111.2 336.6 104.6 340.0 97.4 340.7C87.2 341.8 75.5 333.4 66.9 319.0L62.7 311.9L58.7 320.7C43.3 354.1 21.0 374.0 -1.2 374.0C-23.9 374.0 -47.3 353.5 -60.6 321.9C-62.7 317.1 -64.7 313.3 -65.1 313.6C-65.5 313.8 -67.1 316.4 -68.8 319.3C-72.8 326.4 -80.3 334.5 -85.9 337.8C-89.7 340.0 -91.7 340.5 -97.5 340.5C-103.6 340.5 -105.4 340.0 -110.8 337.1C-118.7 332.8 -126.0 324.8 -130.5 315.5C-134.0 308.1 -138.0 294.6 -138.0 289.8C-138.0 288.3 -138.2 287.0 -138.5 287.0C-138.8 287.0 -143.2 291.2 -148.3 296.3C-159.3 307.4 -166.0 311.2 -175.7 311.8C-193.5 313.0 -206.6 295.9 -210.1 266.7C-210.7 261.6 -211.3 257.4 -211.5 257.2C-211.7 257.0 -214.0 258.5 -216.7 260.4C-223.6 265.3 -233.7 269.9 -240.6 271.2C-248.9 272.7 -254.3 271.1 -259.7 265.4C-265.6 259.4 -267.2 253.6 -267.7 236.7C-268.2 224.4 -268.4 222.9 -269.9 223.5C-282.0 228.3 -289.8 230.2 -296.5 229.8C-302.5 229.5 -304.3 229.0 -307.3 226.7C-312.4 222.8 -314.2 218.8 -314.2 211.6C-314.1 200.7 -309.3 191.6 -299.5 183.6L-294.0 179.2L-303.7 174.0C-358.7 145.1 -398.5 91.4 -411.5 28.5C-420.4 -14.6 -415.0 -62.2 -397.0 -98.0C-388.7 -114.4 -378.8 -128.0 -365.1 -141.5C-361.7 -144.8 -359.0 -147.8 -359.0 -148.2C-359.0 -149.7 -369.3 -145.3 -388.5 -135.4C-420.2 -119.2 -421.6 -119.1 -420.8 -131.7C-420.4 -137.4 -419.5 -140.5 -416.3 -147.2C-409.4 -161.5 -401.3 -169.5 -374.0 -188.6L-365.5 -194.5L-370.0 -194.8C-372.4 -195.0 -379.7 -194.7 -386.1 -194.1C-401.3 -192.7 -417.9 -192.7 -423.6 -194.1C-432.2 -196.3 -431.5 -200.3 -420.8 -210.6C-412.7 -218.5 -405.2 -223.5 -391.7 -230.1L-380.9 -235.4L-390.2 -239.0C-395.3 -241.0 -401.5 -243.7 -404.0 -244.9C-410.6 -248.3 -422.3 -257.4 -426.2 -262.3C-429.9 -266.9 -434.0 -273.3 -434.0 -274.5C-434.0 -275.7 -402.4 -274.3 -388.2 -272.5ZM-235.0 -166.3C-274.2 -161.2 -312.9 -140.6 -338.2 -111.5C-357.6 -89.2 -371.5 -60.7 -376.6 -32.5C-379.1 -18.8 -379.2 14.5 -376.8 27.5C-364.8 91.8 -318.6 142.0 -256.8 157.9C-240.9 162.0 -227.4 163.4 -209.0 162.7C-177.4 161.6 -149.2 152.4 -122.1 134.3C-111.4 127.1 -90.5 106.4 -82.3 95.0C-67.5 74.2 -55.5 46.9 -51.0 23.8C-50.0 18.7 -49.4 17.8 -44.7 14.2C-33.3 5.7 -24.0 1.9 -9.7 -0.0C8.9 -2.5 29.7 3.5 43.3 15.2C46.9 18.3 47.3 19.3 49.1 28.0C56.0 62.0 74.3 95.0 99.2 118.6C122.0 140.0 152.2 155.4 184.5 161.7C198.3 164.4 231.9 164.1 245.7 161.2C268.5 156.3 292.1 146.0 309.8 133.3C360.6 96.9 386.0 32.9 375.3 -32.0C364.6 -97.5 314.2 -149.6 247.5 -164.2C238.9 -166.1 234.3 -166.4 215.5 -166.5C191.0 -166.5 185.0 -165.7 167.0 -160.3C123.8 -147.3 86.5 -115.8 66.2 -75.5C58.6 -60.4 52.6 -39.7 50.5 -21.7L49.9 -16.0L43.7 -19.4C17.3 -34.1 -17.3 -34.4 -45.2 -20.1C-52.6 -16.3 -52.8 -16.2 -53.4 -18.3C-53.7 -19.5 -54.0 -21.8 -54.0 -23.3C-54.0 -24.9 -54.9 -30.6 -56.0 -36.1C-66.1 -85.8 -98.8 -128.0 -144.5 -150.4C-169.0 -162.4 -184.0 -166.0 -212.0 -166.5C-222.7 -166.7 -233.1 -166.6 -235.0 -166.3ZM-202.0 -138.0C-170.5 -134.2 -144.4 -121.4 -121.5 -98.6C-99.7 -76.9 -86.7 -51.5 -82.4 -22.8C-80.4 -9.5 -80.9 11.7 -83.5 24.8C-91.4 65.6 -118.9 102.3 -155.4 120.7C-174.6 130.4 -194.2 135.0 -216.0 135.0C-251.1 135.0 -282.8 122.3 -308.1 98.2C-324.2 82.9 -335.2 65.9 -342.4 45.3C-347.3 30.9 -349.1 20.9 -349.7 3.0C-350.6 -22.7 -346.7 -42.6 -336.6 -63.5C-322.4 -93.0 -296.5 -117.1 -266.7 -128.9C-245.9 -137.2 -222.4 -140.4 -202.0 -138.0ZM228.8 -137.9C250.4 -135.6 271.7 -128.0 288.9 -116.6C318.7 -96.8 338.2 -68.1 345.7 -33.0C348.3 -20.9 348.3 15.7 345.7 28.0C339.9 55.5 327.6 77.9 307.5 97.5C288.1 116.5 263.2 129.2 237.0 133.5C224.7 135.4 203.0 135.4 190.9 133.4C142.3 125.3 100.1 89.5 84.5 42.9C79.8 28.9 78.0 18.9 77.3 3.0C75.4 -42.4 95.5 -82.9 134.4 -111.9C160.9 -131.7 196.3 -141.5 228.8 -137.9ZM-15.7 15.1C-52.5 26.7 -71.6 85.4 -54.9 135.5C-49.0 153.2 -28.6 192.0 -9.0 222.8C-4.3 230.0 -0.3 236.0 0.0 236.0C0.9 236.0 17.0 209.7 25.7 194.0C53.5 144.0 60.6 121.3 57.9 91.6C54.1 50.4 34.9 20.1 8.9 14.1C1.9 12.5 -8.8 12.9 -15.7 15.1Z", "eyes": [{"cx": -216.4, "cy": -2.3, "rx": 134.5, "ry": 136.7, "ang": 176.6}, {"cx": 212.9, "cy": -2.1, "rx": 135.6, "ry": 136.8, "ang": 16.4}]};

  var TAU = Math.PI * 2;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 960px)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  function still() { return reduce.matches || narrow.matches; }
  function clamp(x, a, b) { if (a == null) { a = 0; b = 1; } return Math.min(b, Math.max(a, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var ctx = null, PAL = { ink: '#2a2017', cream: '#efe5cf', rim: '', gold: '#c9973a' };
  var OWL_SIL = new Path2D(OWL.sil), OWL_INK = new Path2D(OWL.ink);
  function circ(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = c; ctx.fill(); }
  function inkScale() { var m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; }

  /* ---------- the pen (op_ink.js: only the parts the owl uses) ---------- */
  function Pen(seed, step) { this.subs = []; this.c = null; this.seed = seed; this.step = step || 3; }
  Pen.prototype.M = function (x, y) { this.c = { p: [[x, y]], z: false }; this.subs.push(this.c); return this; };
  // a smooth curve through key points (Catmull-Rom)
  Pen.prototype.S = function (K) {
    var n = K.length; if (n < 2) return this;
    var at = function (i) { return K[clamp(i, 0, n - 1)]; };
    var tan = function (i) { if (i === 0 || i === n - 1) return null; var a = at(i - 1), b = at(i + 1); return [(b[0] - a[0]) * .5, (b[1] - a[1]) * .5]; };
    this.M(K[0][0], K[0][1]);
    for (var i = 0; i < n - 1; i++) {
      var p0 = at(i), p1 = at(i + 1), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      var m0 = tan(i) || [(p1[0] - p0[0]) * .33, (p1[1] - p0[1]) * .33], m1 = tan(i + 1) || [(p1[0] - p0[0]) * .33, (p1[1] - p0[1]) * .33];
      var m = Math.max(2, Math.ceil(L * 1.15 / this.step));
      for (var k = 1; k <= m; k++) {
        var t = k / m, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
        this.c.p.push([h00 * p0[0] + h10 * m0[0] + h01 * p1[0] + h11 * m1[0], h00 * p0[1] + h10 * m0[1] + h01 * p1[1] + h11 * m1[1]]);
      }
    }
    return this;
  };
  Pen.prototype.P = function (pts) { this.M(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) this.c.p.push([pts[i][0], pts[i][1]]); return this; };
  function pen(seed, step) { return new Pen(seed, step); }

  /* ---------- the G-pen stroke (op_manga.js gp: thin entry, full belly, thin exit, a hand's drift) ---------- */
  function gp(pn, w, o) {
    o = o || {};
    var sc = inkScale(), mn = o.min == null ? .08 : o.min, hd = 1, minW = (o.minPx == null ? .8 : o.minPx) / sc, jit = .07, bias = o.bias || 0;
    var p = new Path2D();
    pn.subs.forEach(function (sub, j) {
      var q = sub.p, n = q.length, i; if (n < 2) return;
      var R = mulberry(pn.seed * 97 + j * 13 + 5), rr = []; for (i = 0; i < 14; i++) rr.push(R());
      var arc = function (pts) { var S = [0]; for (var k = 1; k < pts.length; k++) S.push(S[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return S; };
      var S = arc(q), tot = S[n - 1] || 1, tsc = tot * sc;
      var ti = (o.ti == null ? .2 : o.ti) * (1 + hd * .5 * (rr[0] - .5)), to = (o.to == null ? .32 : o.to) * (1 + hd * .5 * (rr[1] - .5));
      // the ends run on a little past the mark
      var ext = function (a, b, e) { var dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx / l * e, a[1] + dy / l * e]; };
      var cap = Math.min(3.5, tsc * .05) / sc;
      q = [ext(q[0], q[Math.min(2, n - 1)], hd * cap * rr[2])].concat(q, [ext(q[n - 1], q[Math.max(0, n - 3)], hd * cap * rr[3])]); n = q.length;
      S = arc(q); tot = S[n - 1] || 1;
      // the drift: two slow waves across the stroke, in screen pixels
      var A = hd * Math.min(1, tsc / 70) / sc, a1 = .5 * A, a2 = 1.15 * A, f1 = 1 / (9 + 5 * rr[4]), f2 = 1 / (36 + 24 * rr[5]), p1 = rr[6] * TAU, p2 = rr[7] * TAU, out = [];
      for (i = 0; i < n; i++) {
        var pa = q[i > 0 ? i - 1 : 0], pb = q[i < n - 1 ? i + 1 : n - 1], tx = pb[0] - pa[0], ty = pb[1] - pa[1], tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        var d = a1 * Math.sin(S[i] * f1 + p1) + a2 * Math.sin(S[i] * f2 + p2);
        out.push([q[i][0] - ty * d, q[i][1] + tx * d]);
      }
      q = out;
      var gc = -1, gh = 0;
      if (rr[8] < .3 * hd) { gc = tot * (.3 + .4 * rr[9]); gh = (1 + 1.4 * rr[10]) / sc * smooth(140, 200, tsc); }
      var ph = rr[11] * TAU, ph3 = rr[12] * TAU, ph4 = rr[13] * TAU, Lf = [], Rt = [];
      for (i = 0; i < n; i++) {
        var qa = q[i > 0 ? i - 1 : 0], qb = q[i < n - 1 ? i + 1 : n - 1], ux = qb[0] - qa[0], uy = qb[1] - qa[1], ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
        var u = S[i] / tot, pr = mn + (1 - mn) * smooth(0, ti, u) * (1 - smooth(1 - to, 1, u));
        pr *= clamp(1 + bias * (u - .5) * 2, .1, 3) * (1 + jit * Math.sin(S[i] * sc / 37 + ph));
        pr *= 1 + hd * (.11 * Math.sin(S[i] / 4 + ph3) + .09 * Math.sin(S[i] / 13 + ph4));
        var hw = Math.max(minW, w * pr) / 2;
        if (gh > 0) hw *= smooth(gh, gh + 2.5 / sc, Math.abs(S[i] - gc));
        Lf.push([q[i][0] - uy * hw, q[i][1] + ux * hw]); Rt.push([q[i][0] + uy * hw, q[i][1] - ux * hw]);
      }
      p.moveTo(Lf[0][0], Lf[0][1]); for (i = 0; i < n; i++) p.lineTo(Lf[i][0], Lf[i][1]);
      for (i = n - 1; i >= 0; i--) p.lineTo(Rt[i][0], Rt[i][1]); p.closePath();
    });
    ctx.fillStyle = o.col || PAL.ink; ctx.fill(p);
  }

  /* ---------- the head (op_util.js owlEye, owlHead) ---------- */
  // one eye inside a lens: open 0 = the logo's sleepy half-lid, 1 = wide awake; blink 0..1 closes it
  function owlEye(e, open, blink, look) {
    var cx = e.cx, cy = e.cy, hw = lerp(100, 104, open);
    var op = clamp(open), dn = Math.min(.55, Math.max(0, look[1]) * op), lidY0 = cy - 20 + 10 * dn, botY = lerp(cy + 92, cy + 176, op);
    var lidY = lerp(lidY0, cy + 36, blink), bot = lerp(botY, cy + 46, blink), topC = lidY - op * 168 * (1 - blink) * (1 - 1.15 * dn);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 131, 0, TAU); ctx.clip();
    var k = lerp(1 / 3, .9, op), tY = lidY + (topC - lidY) * 2 / 3, bY = lidY + (bot - lidY) * 2 / 3;
    ctx.beginPath(); ctx.moveTo(cx - hw, lidY); ctx.bezierCurveTo(cx - hw * k, tY, cx + hw * k, tY, cx + hw, lidY); ctx.bezierCurveTo(cx + hw * k, bY, cx - hw * k, bY, cx - hw, lidY); ctx.closePath();
    ctx.fillStyle = PAL.cream; ctx.fill();
    ctx.save(); ctx.clip();
    var ir = lerp(46, 58, op), ix = cx + 8 * (1 - op) + look[0] * 24, iy = lerp(cy + 30, cy + 4, op) + look[1] * 14 + 60 * dn;
    circ(ix, iy, ir, PAL.ink); circ(ix + ir * .18, iy - ir * .45, ir * .2, PAL.cream);
    ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - hw, lidY); ctx.bezierCurveTo(cx - hw * k, bY, cx + hw * k, bY, cx + hw, lidY); ctx.stroke();
    var tY2 = lidY + 2 + (topC - 6 * (1 - op) - lidY - 2) * 2 / 3, h2 = hw + 12 * (1 - .7 * op);
    ctx.lineWidth = lerp(20, 11, op); ctx.beginPath(); ctx.moveTo(cx - h2, lidY + 2); ctx.bezierCurveTo(cx - h2 * k, tY2, cx + h2 * k, tY2, cx + h2, lidY + 2); ctx.stroke();
    ctx.restore();
  }
  // o: {x, y, s, rot, open, blink, look:[dx,dy]}
  function owlHead(o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(o.s, o.s);
    if (PAL.rim) { ctx.lineJoin = 'round'; ctx.lineWidth = 2.4 / inkScale(); ctx.strokeStyle = PAL.rim; ctx.stroke(OWL_SIL); }   // on the dark page: a pale rim, so he does not sink into it
    ctx.fillStyle = PAL.cream; ctx.fill(OWL_SIL);
    var op = Array.isArray(o.open) ? o.open : [o.open || 0, o.open || 0], bl = Array.isArray(o.blink) ? o.blink : [o.blink || 0, o.blink || 0];
    OWL.eyes.forEach(function (e, k) { owlEye(e, op[k], bl[k], o.look || [0, 0]); });
    ctx.fillStyle = PAL.ink; ctx.fill(OWL_INK, 'evenodd');
    ctx.restore();
  }

  /* ---------- the seated body (op_oda_owl.js odaOwlBody): layered breast feathers, folded wings ---------- */
  // lite: drawn small, so the barbs and the coverts are left out (they turn to noise under a few px)
  function owlBody(x, y, s, lite) {
    var ink = PAL.ink, cr = PAL.cream;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, 560, 560, 600, 0, 0, TAU); ctx.fill();
    if (PAL.rim) { ctx.lineWidth = 2.4 / inkScale(); ctx.strokeStyle = PAL.rim; ctx.stroke(); }
    var by = 600, rx = 360, ry = 470;
    var shade = function (px, py) { var nx = px / rx, ny = (py - by) / ry, f = (nx - .12) * (nx - .12) + .7 * ny * ny; return clamp(.06 + 1.05 * Math.pow(f, 1.15) + .2 * nx); };
    // the bib's rim: pointed feather tips leaning down, pale over the dark
    var bib = new Path2D(), n = 58, R0 = mulberry(9100), E = function (a) { return [Math.cos(a) * rx, by + Math.sin(a) * ry]; }, i, r;
    for (i = 0; i < n; i++) {
      var a0 = i / n * TAU, a1 = (i + 1) / n * TAU, p0 = E(a0), p1 = E(a1), am = (a0 + a1) / 2, pm = E(am);
      var nxo = Math.cos(am) / rx, nyo = Math.sin(am) / ry, nl = Math.hypot(nxo, nyo); nxo /= nl; nyo /= nl;
      var tx = -nyo, ty = nxo; if (ty < 0) { tx = -tx; ty = -ty; }
      var bu = 14 + R0() * 9, tip = [pm[0] + nxo * bu + tx * bu * .55, pm[1] + nyo * bu + ty * bu * .55];
      if (i === 0) bib.moveTo(p0[0], p0[1]);
      bib.quadraticCurveTo(p0[0] + nxo * bu * .8, p0[1] + nyo * bu * .8, tip[0], tip[1]);
      bib.quadraticCurveTo(p1[0] + nxo * bu * .15, p1[1] + nyo * bu * .15, p1[0], p1[1]);
    }
    bib.closePath();
    ctx.fillStyle = cr; ctx.fill(bib);
    ctx.save(); ctx.clip(bib);
    var R = mulberry(9200), rows = 21;
    for (r = 0; r < rows; r++) {
      var wC = 66 + r * 2.2, d = 27 + r * .9, yr = 300 + r * 27 + r * r * .45, sag = 40 + r * 2.4, dth = wC / rx, off = (r % 2) * dth / 2;
      var rowY = (function (yr, sag) { return function (px) { return yr + sag * (px / rx) * (px / rx); }; })(yr, sag);
      var xs = [], th; for (th = -1.5 + off; th <= 1.5; th += dth * (.92 + .16 * R())) xs.push(rx * Math.sin(th));
      for (i = 0; i + 1 < xs.length; i++) {
        var A = [xs[i], rowY(xs[i])], B = [xs[i + 1], rowY(xs[i + 1])], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        var nx = -(B[1] - A[1]), ny = B[0] - A[0], nl2 = Math.hypot(nx, ny) || 1; nx /= nl2; ny /= nl2; if (ny < 0) { nx = -nx; ny = -ny; }
        var dd = d * (.86 + .28 * R()), sh = shade(M[0], M[1] + dd * .5);
        if (((M[0] / rx) * (M[0] / rx) + ((M[1] - by) / ry) * ((M[1] - by) / ry)) > 1.02) continue;
        var at = (function (A, B, nx, ny, dd) { return function (t, k) { return [A[0] + (B[0] - A[0]) * t + nx * dd * k, A[1] + (B[1] - A[1]) * t + ny * dd * k]; }; })(A, B, nx, ny, dd);
        var pts = [A, at(.13, .58), at(.5, 1), at(.87, .58), B], sd = 9201 + r * 61 + i;
        // in the light the stroke breaks: drop the scallop or keep only its belly
        var brk = clamp((.4 - sh) * 3), u = R();
        if (u < brk * .22) continue;
        if (u < brk * .9) pts = R() < .55 ? pts.slice(1, 4) : R() < .5 ? pts.slice(0, 4) : pts.slice(1);
        if (lite && sh < .55 && u > .6) continue;   // small: thin out the light side of the chest
        var wt = (1.25 + 3.4 * sh) * (.85 + .3 * R());
        gp(pen(sd, 1.2).S(pts), wt, { ti: .32, to: .32, min: .04, col: ink, bias: (R() - .5) * .5, minPx: .7 });
        // nested inner arcs (barbs) where the chest turns away
        var kk = Math.round(clamp((sh - .3) / .55) * 3 + R() * .6 - .3), C = at(.5, -.25);
        if (lite) kk = 0;
        for (var j = 1; j <= kk; j++) {
          var fj = 1 - .25 * j, Pj = (function (fj) { return function (q) { return [C[0] + (q[0] - C[0]) * fj, C[1] + (q[1] - C[1]) * fj]; }; })(fj);
          var b0 = .16 + .06 * j + (R() - .5) * .08, b1 = .84 - .06 * j + (R() - .5) * .08, pr = function (t) { return Math.pow(Math.sin(Math.PI * t), .75); };
          gp(pen(sd + 7 * j, 1.2).S([0, .25, .5, .75, 1].map(function (q) { var t = b0 + (b1 - b0) * q; return Pj(at(t, pr(t))); })), wt * (.6 - .08 * j), { ti: .4, to: .4, min: .04, col: ink, minPx: .6 });
        }
      }
    }
    ctx.restore();
    // folded wings: dark, the logo silhouette, set off from the body by a tapered pale line
    var bez = function (a, b, c, d, t) { var m = 1 - t; return [m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0], m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1]]; };
    var I = function (t) { return bez([300, 260], [330, 760], [420, 1000], [520, 1100], t); }, O = function (t) { return bez([300, 260], [560, 330], [640, 700], [520, 1100], t); };
    var Wp = function (u, v) { var a = I(u), b = O(u); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
    var seq = function (f, k) { var p = []; for (var q = 0; q <= k; q++) p.push(f(q / k)); return p; };
    [-1, 1].forEach(function (sd) {
      ctx.save(); ctx.scale(sd, 1);
      var P = new Path2D(); P.moveTo(300, 260); P.bezierCurveTo(560, 330, 640, 700, 520, 1100); P.bezierCurveTo(420, 1000, 330, 760, 300, 260); P.closePath();
      ctx.fillStyle = ink; ctx.fill(P);
      ctx.save(); ctx.clip(P);
      var RW = mulberry(9500 + (sd > 0 ? 1 : 0)), r2, k2;
      for (r2 = 0; r2 < (lite ? 0 : 4); r2++) {   // coverts: rows of small scales across the shoulder
        var u0 = .1 + r2 * .065, vs = [], v; for (v = .1 + (r2 % 2) * .07; v < .97; v += .15 + RW() * .03) vs.push(v);
        for (var q = 0; q + 1 < vs.length; q++) {
          var a = Wp(u0, vs[q]), b = Wp(u0, vs[q + 1]), m = Wp(u0 + .055, (vs[q] + vs[q + 1]) / 2), q1 = Wp(u0 + .035, vs[q] + (vs[q + 1] - vs[q]) * .15), q3 = Wp(u0 + .035, vs[q] + (vs[q + 1] - vs[q]) * .85);
          gp(pen(9510 + r2 * 20 + q, 1.2).S([a, q1, m, q3, b]), 2.4 + r2 * .3, { ti: .35, to: .35, min: .04, col: cr, minPx: .6 });
        }
      }
      for (k2 = 0; k2 < 6; k2++) {   // the long feathers: edges running down to the tip, each ending in a small hook
        var vv = .14 + k2 * .15, ua = .36 + (k2 % 2) * .03, ub = .9 - k2 * .035;
        var pts2 = seq(function (t) { return Wp(ua + (ub - ua) * t, vv + .04 * t); }, 10), e2 = pts2[pts2.length - 1];
        pts2.push([e2[0] - 9, e2[1] + 4]);
        gp(pen(9530 + k2, 1.2).P(pts2), 3.4 - k2 * .25, { ti: .12, to: .45, min: .05, col: cr, minPx: .6 });
      }
      ctx.restore();
      gp(pen(9300, 2).P(seq(I, 48)), 9, { ti: .12, to: .5, min: .1, col: cr, minPx: .8 });
      gp(pen(9301, 2).P(seq(O, 48)), 5, { ti: .1, to: .35, min: .1, col: cr, minPx: .7 });
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---------- the desk and the Harley (drawn here in the same pen, so the owl can sit behind them) ---------- */
  function shape(pts, fill, w, seed, col) {
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (w) for (var i = 0; i < pts.length; i++) gp(pen(seed + i, 2).S([pts[i], pts[(i + 1) % pts.length]]), w, { ti: .08, to: .1, min: .5, col: col || PAL.cream, minPx: .9 });
  }
  // the Harley open on the desk, its spine at (0, y), w each page's width
  function openBook(y, w) {
    var h = w * .5;
    [-1, 1].forEach(function (sd) {
      ctx.beginPath(); ctx.moveTo(0, y + 6); ctx.bezierCurveTo(sd * w * .35, y - h * .7, sd * w * .75, y - h * .6, sd * w, y - h * .22);
      ctx.lineTo(sd * w, y + 10); ctx.bezierCurveTo(sd * w * .7, y - h * .16, sd * w * .3, y - h * .16, 0, y + 22); ctx.closePath();
      ctx.fillStyle = PAL.gold; ctx.fill();
      ctx.save(); ctx.clip();
      for (var k = 0; k < 4; k++) {   // lines of the verse, in the colour of the ground
        var dy = -h * .3 + k * h * .17, x0 = sd * w * .14, x1 = sd * w * .84;
        gp(pen(800 + k + (sd > 0 ? 10 : 0), 2).S([[x0, y + dy - h * .05], [lerp(x0, x1, .5), y + dy - h * .22], [x1, y + dy - h * .12]]), 3, { ti: .2, to: .4, min: .1, col: PAL.ground, minPx: .6 });
      }
      ctx.restore();
    });
    gp(pen(820, 2).S([[0, y - 2], [0, y + 22]]), 5, { col: PAL.ground });
  }
  // the Harley shut, lying on the ground at (x, y): a low slab with a boss on its cover
  function shutBook(x, y, w) {
    var h = w * .24, t = w * .14;
    ctx.save(); ctx.translate(x, y);
    shape([[-w / 2, -t], [w / 2, -t], [w / 2, 0], [-w / 2, 0]], PAL.cream, 0, 900);
    shape([[-w / 2 + 6, -t - h], [w / 2 - 10, -t - h], [w / 2, -t], [-w / 2, -t]], PAL.gold, 0, 910);
    for (var k = 0; k < 3; k++) gp(pen(930 + k, 2).S([[-w / 2 + 6, -t * (.25 + k * .25)], [w / 2 - 4, -t * (.25 + k * .25)]]), 2, { ti: .2, to: .2, col: PAL.ground, minPx: .6 });
    ctx.beginPath(); ctx.ellipse(0, -t - h * .5, w * .1, h * .24, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = PAL.ground; ctx.stroke();
    ctx.restore();
  }

  /* ---------- palettes, read from biblo.css ---------- */
  function palette(el) {
    var cs = getComputedStyle(el), v = function (n, d) { return (cs.getPropertyValue(n) || '').trim() || d; };
    return { ink: v('--biblo-ink', '#2a2017'), cream: v('--biblo-pale', '#efe5cf'), rim: v('--biblo-rim', ''), gold: v('--biblo-gold', '#c9973a'), ground: v('--biblo-ground', '#15110d') };
  }

  /* ---------- a living owl on one canvas ---------- */
  // pose: 'seated' (the library), 'asleep' (the tree), 'head' (the guide). Owl units: the head is 1034 x 836 about (0, 0).
  var POSES = {
    seated: { box: [-600, -470, 600, 900], head: [0, 0] },
    asleep: { box: [-640, -470, 1060, 1200], head: [0, 40] },
    head: { box: [-640, -560, 640, 560], head: [0, 0] }
  };
  var lives = [];
  function Owl(canvas, pose) {
    this.c = canvas; this.pose = pose; this.cache = null; this.key = '';
    this.t0 = performance.now(); this.nextBlink = 1.5 + Math.random() * 3; this.blinkAt = -9; this.peekAt = -99; this.nextPeek = 9 + Math.random() * 6;
    this.look = [0, 0]; this.lookTo = [0, 0]; this.open = 0; this.openTo = pose === 'asleep' ? 0 : .12; this.tilt = 0; this.tiltTo = 0;
    this.extra = { rot: 0, open: null, blink: null, look: null };
    this.on = false; this.dirty = true;
    lives.push(this);
  }
  Owl.prototype.size = function (w, h) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = w; this.h = h; this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.dpr = dpr; this.cache = null; this.dirty = true;
  };
  // where the head is in CSS px, and its scale
  Owl.prototype.frame = function () {
    var b = POSES[this.pose].box, s = Math.min(this.w / (b[2] - b[0]), this.h / (b[3] - b[1]));
    return { s: s, ox: (this.w - (b[2] - b[0]) * s) / 2 - b[0] * s, oy: (this.h - (b[3] - b[1]) * s) / 2 - b[1] * s };
  };
  Owl.prototype.paintStill = function () {   // the body, desk and book: drawn once per size and palette
    var pal = palette(this.c), key = this.w + 'x' + this.h + JSON.stringify(pal);
    if (this.cache && this.key === key) return;
    this.key = key; PAL = pal;
    if (this.pose === 'head') { this.cache = null; return; }
    var cv = document.createElement('canvas'); cv.width = this.c.width; cv.height = this.c.height;
    ctx = cv.getContext('2d'); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var F = this.frame(); ctx.translate(F.ox, F.oy); ctx.scale(F.s, F.s);
    if (this.pose === 'seated') {   // behind the desk (mural.js draws it): the body stops at its edge, the book lies open on it
      ctx.save(); ctx.beginPath(); ctx.rect(-2000, -2000, 4000, 2000 + 880); ctx.clip();
      owlBody(0, 40, 1); ctx.restore();
      openBook(872, 360);
    } else {
      ctx.save(); ctx.beginPath(); ctx.rect(-2000, -2000, 4000, 2000 + 1160); ctx.clip();
      owlBody(0, 80, .98, F.s < .2); ctx.restore();
      shutBook(600, 1160, 440);
    }
    this.cache = cv;
  };
  Owl.prototype.draw = function (now) {
    var t = (now - this.t0) / 1000, moving = !still(), pose = this.pose;
    this.paintStill();
    PAL = palette(this.c);
    ctx = this.c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.c.width, this.c.height);
    if (this.cache) ctx.drawImage(this.cache, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var F = this.frame(), hp = POSES[pose].head;
    // a blink now and then (sometimes two); asleep, now and then one eye opens a crack and shuts again
    var blink = 0;
    if (moving) {
      if (t > this.nextBlink) { this.blinkAt = t; this.nextBlink = t + 2.6 + Math.random() * 4.5 + (Math.random() < .25 ? -2.3 : 0); }
      var bt = t - this.blinkAt; blink = bt < .09 ? bt / .09 : bt < .2 ? 1 - (bt - .09) / .11 : 0;
      this.look[0] += (this.lookTo[0] - this.look[0]) * .07; this.look[1] += (this.lookTo[1] - this.look[1]) * .07;
      this.open += (this.openTo - this.open) * .05; this.tilt += (this.tiltTo - this.tilt) * .04;
    } else { this.look = this.lookTo.slice(); this.open = this.openTo; this.tilt = this.tiltTo; }
    var open = this.open, bl = [blink, blink], look = this.look, bob = moving ? Math.sin(t * 1.5) : 0, rot = this.tilt;
    if (pose === 'asleep') {
      var pk = moving ? t - this.peekAt : 9, crack = pk < 2.6 ? Math.sin(Math.PI * clamp(pk / 2.6)) : 0;
      if (moving && t > this.nextPeek) { this.peekAt = t; this.nextPeek = t + 11 + Math.random() * 8; }
      bl = [.93, lerp(.93, .5, crack)]; open = 0; look = [-.3, .5];
      rot = .07 + (moving ? .018 * Math.sin(t * .55) : 0); bob = moving ? Math.sin(t * .55) * 1.6 : 0;
    } else if (pose === 'seated') rot += moving ? .022 * Math.sin(t * .7) : 0;
    var x = this.extra;
    if (x.open != null) open = x.open;
    if (x.blink != null) bl = [Math.max(bl[0], x.blink), Math.max(bl[1], x.blink)];
    if (x.look) look = x.look;
    ctx.translate(F.ox, F.oy); ctx.scale(F.s, F.s);
    owlHead({ x: hp[0], y: hp[1] + bob * 5, s: pose === 'asleep' ? .98 : 1, rot: rot + (x.rot || 0), open: open, blink: bl, look: look });
    this.dirty = false;
  };
  // the head's centre on the page, for aiming the eyes
  Owl.prototype.headAt = function () {
    var r = this.c.getBoundingClientRect(), F = this.frame(), hp = POSES[this.pose].head;
    return [r.left + F.ox + hp[0] * F.s, r.top + F.oy + hp[1] * F.s, F.s];
  };
  // eyes toward a point on the page (a little), and the head tips toward it
  Owl.prototype.lookAt = function (px, py, k) {
    var h = this.headAt(), dx = px - h[0], dy = py - h[1], d = Math.hypot(dx, dy) || 1, reach = Math.max(260, 900 * h[2]);
    var m = Math.min(1, d / reach) * (k || 1);
    this.lookTo = [clamp(dx / d * m, -1, 1), clamp(dy / d * m * .8, -.6, .8)];
    this.tiltTo = clamp(dx / reach, -1, 1) * .06;
    if (this.pose === 'seated') this.openTo = d < reach * .9 ? .45 : .12;   // he wakes a little when the hand comes near
  };

  // one loop for every owl on screen
  var running = false;
  function loop(now) {
    running = false;
    var any = false;
    lives.forEach(function (o) { if (o.on && o.c.isConnected && (!still() || o.dirty)) { o.draw(now); if (!still()) any = true; } });
    if (any) { running = true; requestAnimationFrame(loop); }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var o = e.target._owl; if (o) { o.on = e.isIntersecting; if (o.on) { o.dirty = true; kick(); } } });
  }, { rootMargin: '80px' }) : null;
  function watch(o) { if (seen) seen.observe(o.c); else o.on = true; kick(); }
  function repaintAll() { lives.forEach(function (o) { o.cache = null; o.dirty = true; }); kick(); }
  // the hand: each owl in view looks toward it
  if (fine.matches) window.addEventListener('pointermove', function (e) {
    if (still()) return;
    lives.forEach(function (o) { if (o.on && o.pose === 'seated' && !o.guide) o.lookAt(e.clientX, e.clientY, .8); });
  }, { passive: true });

  /* ---------- in the murals: the slots mural.js leaves ---------- */
  function mount(node) {
    var slot = node.querySelector('.m-biblo');
    if (!slot) return;
    var pose = slot.getAttribute('data-pose') || 'seated', x = +slot.getAttribute('x'), y = +slot.getAttribute('y'), w = +slot.getAttribute('width'), h = +slot.getAttribute('height');
    var key = [pose, x, y, w, h].join(',');
    var cv = node._biblo;
    if (cv && cv.isConnected && cv._key === key) return;
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'biblo m-layer biblo-' + pose; cv.setAttribute('aria-hidden', 'true');
      cv._owl = new Owl(cv, pose); node._biblo = cv;
    }
    cv._key = key;
    var layer = slot.parentNode, d = layer && layer.style ? layer.style.getPropertyValue('--d') : '';
    if (d) cv.style.setProperty('--d', d);
    cv.style.left = x + 'px'; cv.style.top = y + 'px';
    cv._owl.size(w, h);
    node.appendChild(cv);
    watch(cv._owl);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.mural[data-scene]'), function (node) {
    if ('MutationObserver' in window) new MutationObserver(function () { mount(node); }).observe(node, { childList: true });
    mount(node);
  });

  /* ---------- the guide: his head leans in from the edge of the page ---------- */
  // Each entry: the pinned chapter, the edge he comes from (left or right), and the free box beside the words
  // (stage px) he must fit in, from which his size follows. look: what he looks at.
  var GUIDES = [
    { // the owl's own library: the rings of all the sets; he leans in from the right, beside them
      id: 'library', edge: 'right',
      box: function (S, q) {
        var g = q('.gloss-in'), W = S.width, col = Math.max(150, Math.min(190, W * 0.12)) + 26;
        return { x0: W - col + 6, x1: W, y0: S.height * .16, y1: S.height * .9, cy: S.height * .5, avoid: g ? [g] : [] };
      },
      look: function (q) { return q('.lib-center'); }
    },
    { // the first world: the wall of books; he leans in from the left, under the number
      id: 'pressure-story', edge: 'left',
      box: function (S, q) {
        var now = q('.fd-now'), main = q('.fd-main'), plate = q('.plate');
        if (!now || !main || !plate) return null;
        return { x0: 0, x1: main.left - 14, y0: now.bottom + 26, y1: plate.bottom - 6, cy: (now.bottom + plate.bottom) / 2 + 20, avoid: [now] };
      },
      look: function (q) { return q('.fd-wall'); }
    }
  ];
  // the head's extent in owl units, and how much of it shows when he leans in
  var HEAD_W = 1034, HEAD_H = 836, SHOW = .6, MIN_H = 150, MAX_H = 330;
  function guide(G) {
    var section = document.getElementById(G.id);
    if (!section) return;
    var stage = section.querySelector('.stage');
    if (!stage) return;
    var cv = document.createElement('canvas'); cv.className = 'biblo biblo-guide biblo-from-' + G.edge; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
    stage.appendChild(cv);
    var owl = new Owl(cv, 'head'); owl.guide = true; cv._owl = owl;
    function q(sel) {
      var e = stage.querySelector(sel); if (!e) return null;
      var r = e.getBoundingClientRect(), s = stage.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      return { left: r.left - s.left, right: r.right - s.left, top: r.top - s.top, bottom: r.bottom - s.top, width: r.width, height: r.height };
    }
    // fit him in the box: the biggest head whose showing part fits, clear of every word in the stage
    function measure() {
      var s = stage.getBoundingClientRect(), S = { width: s.width, height: s.height }, B = G.box(S, q);
      if (!B) return null;
      var words = [];
      stage.querySelectorAll('p, h2, h3, li, b, label, button, .kicker, .gloss-marks, .lib-center, .fd-now, .ld-head, .ld-row, .lib-slip').forEach(function (e) {
        if (e === cv) return;
        var cs = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(e);   // the words themselves, not their boxes
        var r = rg.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || +cs.opacity < .05) return;
        words.push({ left: r.left - s.left - 28, right: r.right - s.left + 28, top: r.top - s.top - 24, bottom: r.bottom - s.top + 24 });
      });
      for (var hh = MAX_H; hh >= MIN_H; hh -= 10) {
        var ww = hh * HEAD_W / HEAD_H, vis, cx, cy, ok = true;
        vis = SHOW * ww;
        if (vis > B.x1 - B.x0 || hh > B.y1 - B.y0) continue;
        cy = clamp(B.cy != null ? B.cy : (B.y0 + B.y1) / 2, B.y0 + hh / 2, B.y1 - hh / 2);
        cx = G.edge === 'left' ? vis - ww / 2 : S.width - vis + ww / 2;
        var r0 = G.edge === 'left' ? { left: 0, right: vis, top: cy - hh / 2, bottom: cy + hh / 2 } : { left: S.width - vis, right: S.width, top: cy - hh / 2, bottom: cy + hh / 2 };
        for (var i = 0; i < words.length && ok; i++) { var w = words[i]; if (w.left < r0.right && w.right > r0.left && w.top < r0.bottom && w.bottom > r0.top) ok = false; }
        if (ok) return { cx: cx, cy: cy, hh: hh, ww: ww, S: S };
      }
      return null;
    }
    function away(P) {   // where he hides: just past the edge
      return [(G.edge === 'left' ? -1 : 1) * P.ww * .75, 0];
    }
    function pose(P) {
      var pad = P.ww * .22, w = P.ww + pad * 2, h = P.hh + pad * 2;
      if (owl.w !== Math.round(w) || owl.h !== Math.round(h)) owl.size(Math.round(w), Math.round(h));
      cv.style.left = (P.cx - w / 2) + 'px'; cv.style.top = (P.cy - h / 2) + 'px';
    }
    // where his eyes rest: on the figure, aimed from his place fully in (so the aim does not depend on the scroll)
    var figLook = [0, 0], figTilt = 0;
    function aim() {
      var r = G.look(q), s = stage.getBoundingClientRect(), tr = cv.style.transform, was = cv.hidden;
      cv.style.transform = 'none'; cv.hidden = false;
      if (r) owl.lookAt(s.left + r.left + r.width / 2, s.top + r.top + r.height / 2, .9);
      cv.style.transform = tr; cv.hidden = was;
      figLook = owl.lookTo.slice(); figTilt = owl.tiltTo; owl.look = figLook.slice(); owl.tilt = figTilt;
    }
    // his place is measured once per size of the window, while the first step's words are on the page; null: no room
    var place, placed = false;
    function settle() {
      if (placed) return true;
      if (section.getAttribute('data-step') !== '0' || (gloss && gloss.classList.contains('turning'))) return false;
      placed = true; place = measure();
      if (place) { pose(place); aim(); }
      return true;
    }
    function unsettle() { placed = false; place = null; }
    // how far in he is, from the scroll alone: he comes in over the last stretch before the stage pins, is fully in
    // while the first step holds, and withdraws over the stretch before the second step's top reaches the line at
    // which story.js turns the step (56% of the window). Back up the page, the same in reverse.
    var IN = .3, OUT = .26, GAP = .05, LINE = .56;
    function progress() {
      var vh = window.innerHeight, bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 58;
      var top = section.getBoundingClientRect().top, s1 = steps[1] ? steps[1].getBoundingClientRect().top : section.getBoundingClientRect().bottom;
      var kin = clamp((bar + IN * vh - top) / (IN * vh)), kout = clamp((s1 - (LINE + GAP) * vh) / (OUT * vh));
      return Math.min(kin, kout);
    }
    var k = 0, raf = 0, side = G.edge === 'right' ? -1 : 1;
    // his eyes (idle life, not tied to the scroll): each time he arrives fully in, they open from the sleepy half-lid,
    // he blinks, then looks over the figure; now and then he glances out at the reader and back. arriveAt is reset
    // whenever he is more than half-way out, so every pass replays it.
    var arriveAt = -1, nextGlance = 0, glanceAt = -99, ptrLook = null;
    function render(now) {
      var rm = reduce.matches, e = rm ? k : smooth(0, 1, k);
      if (rm) {   // held still: eyes open, on the figure, no blinks
        owl.extra.rot = .22 * side * (1 - e) + .06 * side; owl.extra.open = lerp(.15, .7, e); owl.extra.blink = null; owl.extra.look = figLook;
        owl.draw(now); return;
      }
      if (k < .5) arriveAt = -1;
      else if (k > .97 && arriveAt < 0) { arriveAt = now; nextGlance = 4.5 + Math.random() * 2; glanceAt = -99; owl.nextBlink = (now - owl.t0) / 1000 + 4 + Math.random() * 2; }
      var ta = arriveAt < 0 ? -1 : (now - arriveAt) / 1000, wake = ta < 0 ? 0 : smooth(.25, 1.05, ta);
      owl.extra.open = lerp(.12, lerp(.24, .78, wake), e);
      owl.extra.blink = ta > 1.25 && ta < 1.45 ? Math.sin(Math.PI * (ta - 1.25) / .2) : null;
      // where the eyes go: the figure (pulled a little toward the hand), then and now a glance out at the reader
      var base = ptrLook ? [lerp(figLook[0], ptrLook[0], .3), lerp(figLook[1], ptrLook[1], .3)] : figLook;
      if (ta > nextGlance) { glanceAt = ta; nextGlance = ta + 5.5 + Math.random() * 4; }
      var g = ta - glanceAt, gl = g >= 0 && g < 1.6 ? smooth(0, .2, g) * (1 - smooth(1.35, 1.6, g)) : 0;
      owl.lookTo = [lerp(base[0], 0, gl * .9), lerp(base[1], .04, gl * .9)]; owl.tiltTo = figTilt;
      owl.extra.look = null;
      // he comes in tipped toward the page and rights himself; having looked, he tips his head, and again now and then
      owl.extra.rot = .22 * side * (1 - e) + .06 * side + (ta > 1.7 ? .08 * side * (.5 - .5 * Math.cos(TAU * (ta - 1.7) / 8)) : 0);
      owl.draw(now);
    }
    function frame(now) {   // idle life while he is in view
      raf = 0;
      if (cv.hidden || reduce.matches) return;
      render(now);
      raf = requestAnimationFrame(frame);
    }
    function update() {
      queued = false;
      k = narrow.matches ? 0 : progress();
      if (k <= 0 || !settle() || !place) { cv.hidden = true; return; }
      var e = reduce.matches ? k : smooth(0, 1, k), a = away(place);
      cv.style.transform = 'translate3d(' + (a[0] * (1 - e)).toFixed(1) + 'px,' + (a[1] * (1 - e)).toFixed(1) + 'px,0)';
      if (cv.hidden) { cv.hidden = false; arriveAt = -1; owl.look = figLook.slice(); owl.nextBlink = (performance.now() - owl.t0) / 1000 + 1.2 + Math.random() * 2; }
      if (reduce.matches) render(performance.now());
      else if (!raf) raf = requestAnimationFrame(frame);
    }
    var steps = section.querySelectorAll('.step'), gloss = section.querySelector('.gloss'), queued = false;
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    function relayout() { unsettle(); onScroll(); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', relayout);
    [reduce, narrow].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', relayout); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    // back on the first step from the second, the words return a moment after the step turns: look again then
    new MutationObserver(onScroll).observe(section, { attributes: true, attributeFilter: ['data-step'] });
    if (gloss) new MutationObserver(onScroll).observe(gloss, { attributes: true, attributeFilter: ['class'] });
    // the hand: his eyes follow it a little, and come back to the figure
    if (fine.matches) window.addEventListener('pointermove', function (ev) {
      if (cv.hidden || still()) return;
      owl.lookAt(ev.clientX, ev.clientY, .9); ptrLook = owl.lookTo.slice(); owl.tiltTo = figTilt;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { ptrLook = null; });
    onScroll();
  }
  GUIDES.forEach(guide);

  /* ---------- the theme, the size of the window, the motion setting ---------- */
  if ('MutationObserver' in window) new MutationObserver(repaintAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  [reduce, narrow, window.matchMedia('(prefers-color-scheme: dark)')].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', repaintAll); });

  window.HARLEY_BIBLO = { Owl: Owl, mount: mount };
})();
