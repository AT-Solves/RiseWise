# Unicode 17.0.0 data (test fixtures)

Official Unicode Character Database files used **only by tests** for grapheme-boundary validation
(DR-095, [ADR-0045](../../../../../docs/architecture/decisions/0045-grapheme-boundary-validation-within-a-passage.md) §2.6, §2.7).
They are not used at run time and are **unmodified** copies of the published files.

| File | Source | SHA-256 |
|---|---|---|
| `auxiliary/GraphemeBreakTest.txt` | https://www.unicode.org/Public/17.0.0/ucd/auxiliary/GraphemeBreakTest.txt | `e2d134d2c52919bace503ebb6a551c1855fe1a1faec18478c78fff254a1793ec` |
| `auxiliary/GraphemeBreakProperty.txt` | https://www.unicode.org/Public/17.0.0/ucd/auxiliary/GraphemeBreakProperty.txt | `d6b51d1d2ae5c33b451b7ed994b48f1f4dc62b2272a5831e7fd418514a6bae89` |
| `DerivedCoreProperties.txt` | https://www.unicode.org/Public/17.0.0/ucd/DerivedCoreProperties.txt | `24c7fed1195c482faaefd5c1e7eb821c5ee1fb6de07ecdbaa64b56a99da22c08` |
| `emoji/emoji-data.txt` | https://www.unicode.org/Public/17.0.0/ucd/emoji/emoji-data.txt | `2cb2bb9455cda83e8481541ecf5b6dfda66a3bb89efa3fa7c5297eccf607b72b` |

The same values are kept in code as `UNICODE_17_DATA_SHA256` (`packages/core/src/grapheme.ts`), and the
tests refuse to use a file whose SHA-256 differs.

## Licence

These files are © Unicode, Inc. and are distributed under the **Unicode License V3**
(SPDX `Unicode-3.0`). The licence's copyright and permission notice is in [`LICENSE`](LICENSE), copied
from the Unicode Consortium's `unicode-org/unicodetools` repository, which publishes byte-identical
copies of these four files. Each file's header also refers to https://www.unicode.org/terms_of_use.html.
The Unicode name is not used to promote RiseWise.

## Rules

- Do not edit these files. `.gitattributes` keeps git from converting their line endings or flagging their
  original whitespace.
- Unicode 18 data is not vendored (DR-095).
- Replacing them is a governed change (DR-095 (9)).
