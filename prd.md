This is a solid start. Since you're working in **Antigravity**, you can leverage the AI agents to handle the heavy lifting of the boilerplate code while you focus on the game design and the "feel" of the combat.

Below is a concise **Product Requirements Document (PRD)** to keep your project on track, followed by a specific prompt you can feed into Antigravity to build that card selection prototype.

---

## 📜 Project Dungeon: Product Requirements Document

### 1. Project Overview

A web-based, rogue-like dungeon crawler where combat and progression are handled through a card-based system. The player navigates floors, defeats enemy cards in turn-based combat, and upgrades their character through post-battle rewards.

### 2. Core Gameplay Loop

1. **Dungeon Floor:** Player encounters an enemy card (HP/ATK stats).
2. **Turn-Based Combat:** Player and Enemy trade blows based on stats until one is defeated.
3. **Reward Phase:** Upon victory, three random power-up cards are presented.
4. **Progression:** Stats are updated, and the player moves to a harder floor.

### 3. Key Features

* **Combat System:** Simple math-based trading ($Player HP - Enemy ATK$).
* **Reward Logic:** Randomly weighted card generation (Heal vs. Stat Up vs. New Power).
* **Visual Identity:** Pixel art aesthetic with "juice" (animations for hits and transitions).
* **Tech Stack:** Phaser.js (Engine) + Antigravity (IDE/Development).

---

## 🛠️ Antigravity Prompt: Card Selection Prototype

You can copy and paste the block below directly into your Antigravity agent chat. It is designed to be specific enough that the agent will generate a working Phaser scene for you.

> **Prompt for Antigravity:**
> "I need you to create a Phaser 3 scene called `RewardScene`. This is a test for a card selection mechanic.
> **The Requirements:**
> 1. Create 3 simple rectangular cards (placeholders for now) using `Phaser.GameObjects.Rectangle` or basic sprites.
> 2. Initially, these cards should be positioned off-screen at the bottom ($y > 600$).
> 3. Use a **Tween** to animate all three cards sliding up into the center of the screen simultaneously when the scene starts.
> 4. Each card should be interactive. When a user clicks a card:
> * Remove any existing white borders from other cards.
> * Add a **3px white border** to the selected card to highlight it.
> * Log the 'ID' of the selected card to the console.
> 
> 
> 5. Ensure the cards are spaced evenly across the horizontal axis.
> 
> 
> Please provide the full `RewardScene` class and the basic `GameConfig` to run it in a standard web environment."

---

