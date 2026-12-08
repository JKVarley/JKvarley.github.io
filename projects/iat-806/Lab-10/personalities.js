// IAT 806 · Lab 10 starter · personalities.js
// ------------------------------------------------------------
// Everything that makes brave, timid, and shy creatures DIFFERENT
// lives in this file. The Creature class doesn't know which
// personality it has. It just asks it: "how do I chase?"
//
// To add a new personality you only touch THIS file:
//   1. write a class that extends Personality
//   2. add it to the list in randomPersonality()
//
// index.html loads this file BEFORE sketch.js.
// ------------------------------------------------------------

// what every personality has: a colour, a chase() and a flee()
class Personality {
  constructor(color, fleeSpeed) {
    this.color = color;
    this.fleeSpeed = fleeSpeed;
  }

  // every personality writes its own chase()
  chase(creature, target) {}

  // run straight away from the target.
  // A personality can use this one, or write its own flee().
  flee(creature, target) {
    // Idea 1: choose a direction away from danger, then bounce off the walls.
    if (creature.fleeVelocityX === null) {
      let angle = atan2(creature.y - target.y, creature.x - target.x);
      creature.fleeVelocityX = cos(angle) * this.fleeSpeed;
      creature.fleeVelocityY = sin(angle) * this.fleeSpeed;
    }

    creature.x += creature.fleeVelocityX;
    creature.y += creature.fleeVelocityY;

    if (creature.x > width - 15) {
      creature.x = width - 15;
      creature.fleeVelocityX *= -1;
      creature.fleeBounces++;
    }
    if (creature.x < 15) {
      creature.x = 15;
      creature.fleeVelocityX *= -1;
      creature.fleeBounces++;
    }
    if (creature.y > height - 15) {
      creature.y = height - 15;
      creature.fleeVelocityY *= -1;
      creature.fleeBounces++;
    }
    if (creature.y < 15) {
      creature.y = 15;
      creature.fleeVelocityY *= -1;
      creature.fleeBounces++;
    }
  }
}

class Brave extends Personality {
  constructor() {
    super([255, 200, 0], 2); // yellow, flees slowly
  }

  // comes at you fast
  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.05);
    creature.y = lerp(creature.y, target.y, 0.05);
  }
}

class Timid extends Personality {
  constructor() {
    super([140, 190, 255], 5); // blue, flees fast
  }

  // comes at you slowly
  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.015);
    creature.y = lerp(creature.y, target.y, 0.015);
  }
}

// Idea 3: Shy creatures chase, but stop when they get within 70 pixels.
class Shy extends Personality {
  constructor() {
    super([180, 140, 255], 4);
  }

  chase(creature, target) {
    if (dist(creature.x, creature.y, target.x, target.y) > 70) {
      creature.x = lerp(creature.x, target.x, 0.03);
      creature.y = lerp(creature.y, target.y, 0.03);
    }
  }
}

// the only place that lists every personality
function randomPersonality() {
  // Idea 3: include Shy in the possible personality choices.
  return random([new Brave(), new Timid(), new Shy()]);
}
