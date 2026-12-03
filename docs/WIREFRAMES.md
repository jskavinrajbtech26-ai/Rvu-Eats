# RVU Eats: Wireframes

These text wireframes are a starting point. The brief asks for sketches on paper or in Figma before
coding. Replace or add photos of your paper sketches (or a Figma link) in this folder.

## Page map (brief vs. this app)

| Brief asks for | In the app | Route |
|---|---|---|
| Home | Order Food (menu explorer, the first page after login) | `#/student` |
| About | About RVU Eats | `#/about` |
| Dashboard | Kitchen terminal (vendor queue and tabs) | `#/vendor` |
| Extra page | Active Orders and Passes | `#/orders` |
| Entry | Login page (student and kitchen) | `#/` |

## Phone layout (under 768px)

```
+-----------------------------------+
| RVU Eats          [moon] [Sign out]|
+-----------------------------------+
| Search dishes                     |
| [MM Foods] [Big Mingos] [Hari's]  |
+-----------------------------------+
| [dish card]        [dish card]    |
| [dish card]        [dish card]    |
|            ...                    |
+-----------------------------------+
| Order   | Passes | About | Tray   |  <- fixed bottom bar
+-----------------------------------+
```

## Desktop layout (768px and wider)

```
+-----------------------------------------------------------------------+
| RVU Eats   Order Food | Active Orders and Passes | About  [moon] [Tray]|
+-----------------------------------------------------------------------+
| Filters: canteen, Veg, Under ₹100, Sort                                |
+-----------------------------------------------------------------------+
| [dish card]   [dish card]   [dish card]   [dish card]                  |
| [dish card]   [dish card]   [dish card]   [dish card]                  |
+-----------------------------------------------------------------------+
```

## About page

```
+-----------------------------------------------------------------------+
| About RVU Eats                                                         |
+--------------------------------------------+--------------------------+
| What RVU Eats does (paragraph)             | How to order (steps 1-3) |
+--------------------------------------------+--------------------------+
| Canteens: MM Foods, Big Mingos, Hari's Super Sandwich                 |
+-----------------------------------------------------------------------+
| About this build (prototype notes)                                     |
+-----------------------------------------------------------------------+
```

## Kitchen terminal (Dashboard)

```
+-----------------------------------------------------------------------+
| Kitchen terminal: MM Foods                                  [Sign out] |
+-----------------------------------------------------------------------+
| Stages: Preparing | Ready | Handover | Completed                      |
+-----------------------------------------------------------------------+
| Order card: token, items, slot, student name   [Mark ready for pickup]|
| Order card: token, items, slot, student name   [Handover action]      |
+-----------------------------------------------------------------------+
```

## Login page

```
+-----------------------------------------------------------------------+
| RVU Eats                                                               |
| [ Student Login ]  [ Kitchen Login ]                                   |
| Name, USN (format: XX DEPT NNN), email  |  Canteen, 8-character PIN   |
+-----------------------------------------------------------------------+
```

## Checklist before the demo

- [ ] Sketches on paper or Figma exist for Home, About and Dashboard
- [ ] Photos or links are saved in this folder
- [ ] Each sketch matches the page it describes
