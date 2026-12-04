WISPER COLLECTIONS - how to use
================================
Open index.html in a browser (or upload the whole folder to any web host).
Internet is needed only for the Google Fonts (Bodoni Moda, Jost); fallbacks are built in.

REPLACING IMAGES (no code changes needed)
  public/images/hero-glasses.jpg          Glass hero, landscape ~1920x1100
  public/images/hero-watch.jpg            Watch hero, portrait ~1200x1500
  public/images/products/glasses/glass-01.jpg ... glass-06.jpg   (4:5, e.g. 800x1000)
  public/images/products/watches/watch-01.jpg ... watch-06.jpg   (4:5, e.g. 800x1000)
  public/images/gift/glass-gift/glass-01.jpg   Gift reveal image for glass-01
  public/images/gift/watch-gift/watch-01.jpg ... watch-05.jpg   Gift reveal images for watches
Keep the same filenames, or change the paths in the matching product data file.
The current images are labelled placeholders, not photographs.

EDITING PRODUCTS, PRICES, CONTACT DETAILS
  js/products.js         - CONFIG (currency, email, phone, address) and hero image paths.
  js/products-glass.js   - Glass product data.
  js/products-watches.js - Watch product data.
  CONFIG.phone is used for the contact phone link and WhatsApp checkout.
  Products use beforePrice for the crossed-out price and afterPrice for the selling price.
  Current defaults use about 20% off; update both values to your real prices.
  For a glass gift, set gift: true and giftImage to the gift's project-relative image path.
  In a watch product, set gender to "male", "female", "couples", or "all".
  The home page shows all watches together, alternating Female, Male, Couples, then All products
  so available genders stay interleaved. Gender buttons filter to Male, Female, or Couples.
  Products tagged "all" remain in the unfiltered view and are not shown by gender-specific buttons.
  Couples products can optionally include a couplesRatio string such as "2/5"; it is displayed as entered.
  Set gift to true and giftImage to a project-relative image path to show a gift badge and reveal slider.
  Set gift to false if the product has no gift. Existing watch-01 through watch-05 use matching gift images.
  When a gift exists, a centered drag handle overlays the product image on collection cards and product pages.
  The gift also previews automatically after 5 seconds if the handle has not been used.
  Copy a product block in its category file to add another product.

HOW THINGS WORK
  - All watch and glass products are listed on the home page. The Glass and Wristwatch navigation links
    scroll to their home page collections; old #/glass and #/watches links still work.
  - Cart is saved in the browser (localStorage).
  - Checkout opens WhatsApp with the order items, quantities, total, and customer details prefilled.
    If a cart product includes a gift, the message notes one gift per order. The customer must send
    the WhatsApp message to confirm the order; no payment is taken on the site.
  - Contact form opens the visitor's email app addressed to CONFIG.email.
  - About text lives in js/app.js, function viewAbout.
