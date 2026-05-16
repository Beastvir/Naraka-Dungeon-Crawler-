const config = {
    type: Phaser.AUTO,
    width: 600,
    height: 700,
    parent: 'game-container',
    backgroundColor: '#111118',
    scene: [CombatAnimationScene],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
};

const game = new Phaser.Game(config);
