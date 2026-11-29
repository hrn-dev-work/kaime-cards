# Turn betting picks into a card image

[![日本語](https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-0969da?style=for-the-badge)](./README.md) [![English](https://img.shields.io/badge/English-57606a?style=for-the-badge)](./README.en.md)

This page draws a green card for Japanese horse-racing picks. It covers WIN5 (five races) and a single G1 race. It counts combinations and yen, and it checks whether two tickets buy the same combination.

There is no install and no account.

[Open in the browser](https://hrn-dev-work.github.io/kaime-cards/)

In the repository settings, set Pages to deploy from GitHub Actions. Opening `index.html` from a local copy does the same thing.

## Samples

These are the examples that load with the page, exported as PNG.

### WIN5

![WIN5 example: 48 and 16 points, 64 points in total](docs/images/win5.png)

### G1

![Japan Cup example: win, quinella nagashi, and trio box, 9 points in total](docs/images/g1.png)

The page does not send picks anywhere, and it does not place a bet. Human instructions are in [Japanese](docs/ja/usage.md). Agents should read `CONTEXT.md`.
