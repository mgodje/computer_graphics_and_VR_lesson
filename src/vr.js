import * as THREE from "three";

import { VRButton } from "three/addons/webxr/VRButton.js";

import {
    XRControllerModelFactory
} from "three/addons/webxr/XRControllerModelFactory.js";


export function setupVR(renderer, camera, scene, controls) {

    /**
     * Enable WebXR
     */

    renderer.xr.enabled = true;

    renderer.xr.setReferenceSpaceType("local-floor");

    // Reduce rendering load on standalone VR headsets
    renderer.xr.setFramebufferScaleFactor(0.8);

    document.body.appendChild(
        VRButton.createButton(renderer)
    );


    /**
     * Player rig
     *
     * Moving the rig moves the camera and controllers
     * together without interfering with headset tracking.
     */

    const player = new THREE.Group();

    scene.add(player);
    player.add(camera);


    /**
     * Save the desktop camera state
     */

    const desktopPosition = new THREE.Vector3();
    const desktopQuaternion = new THREE.Quaternion();
    const desktopTarget = new THREE.Vector3();


    /**
     * Controller models
     */

    const controllerModelFactory =
        new XRControllerModelFactory();

    for (let i = 0; i < 2; i++) {

        // Controller pointing space
        const controller = renderer.xr.getController(i);

        player.add(controller);

        // Controller physical grip space
        const grip = renderer.xr.getControllerGrip(i);

        grip.add(
            controllerModelFactory.createControllerModel(grip)
        );

        player.add(grip);
    }


    /**
     * Movement settings
     */

    const movementSpeed = 1.5;
    const deadZone = 0.2;

    const snapAngle = THREE.MathUtils.degToRad(30);

    let canTurn = true;

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const movement = new THREE.Vector3();

    const headBefore = new THREE.Vector3();
    const headAfter = new THREE.Vector3();


    /**
     * When entering VR
     */

    renderer.xr.addEventListener("sessionstart", () => {

        // Save the desktop camera position
        desktopPosition.copy(camera.position);
        desktopQuaternion.copy(camera.quaternion);
        desktopTarget.copy(controls.target);

        controls.enabled = false;

        // Reset the camera so WebXR handles head tracking
        camera.position.set(0, 0, 0);
        camera.quaternion.identity();

        // Starting position in the virtual environment
        player.position.set(0, 0, 5);
        player.rotation.set(0, 0, 0);

        player.updateMatrixWorld(true);

        canTurn = true;
    });


    /**
     * When exiting VR
     */

    renderer.xr.addEventListener("sessionend", () => {

        // Reset the player rig
        player.position.set(0, 0, 0);
        player.rotation.set(0, 0, 0);

        // Restore the desktop camera
        camera.position.copy(desktopPosition);
        camera.quaternion.copy(desktopQuaternion);

        controls.target.copy(desktopTarget);
        controls.enabled = true;

        controls.update();
    });


    /**
     * Read the controller joystick
     */

    function getJoystick(gamepad) {

        if (!gamepad) {
            return { x: 0, y: 0 };
        }

        // Quest controllers normally use axes 2 and 3
        const x = gamepad.axes.length >= 4
            ? gamepad.axes[2]
            : gamepad.axes[0] ?? 0;

        const y = gamepad.axes.length >= 4
            ? gamepad.axes[3]
            : gamepad.axes[1] ?? 0;

        return {
            x: Math.abs(x) > deadZone ? x : 0,
            y: Math.abs(y) > deadZone ? y : 0
        };
    }


    /**
     * Update movement every frame
     */

    function update(deltaTime) {

        const session = renderer.xr.getSession();

        if (!session) return;

        const xrCamera = renderer.xr.getCamera();

        let moveX = 0;
        let moveY = 0;
        let turnX = 0;


        // Read each controller's joystick
        for (const input of session.inputSources) {

            if (!input.gamepad) continue;

            const joystick = getJoystick(input.gamepad);

            if (input.handedness === "left") {

                moveX = joystick.x;
                moveY = joystick.y;

            } else if (input.handedness === "right") {

                turnX = joystick.x;
            }
        }


        /**
         * Head-relative movement
         */

        xrCamera.getWorldDirection(forward);

        // Keep movement horizontal
        forward.y = 0;

        if (forward.lengthSq() > 0.0001) {

            forward.normalize();

        } else {

            forward.set(0, 0, -1);
            forward.applyQuaternion(player.quaternion);
        }

        // Calculate the right direction
        right.crossVectors(forward, player.up).normalize();

        movement.set(0, 0, 0);

        movement.addScaledVector(forward, -moveY);
        movement.addScaledVector(right, moveX);

        // Prevent faster diagonal movement
        if (movement.length() > 1) {
            movement.normalize();
        }

        movement.multiplyScalar(
            movementSpeed * deltaTime
        );

        player.position.add(movement);


        /**
         * Snap turning
         */

        if (Math.abs(turnX) > 0.7 && canTurn) {

            // Find the headset's position before turning
            xrCamera.getWorldPosition(headBefore);

            const angle = -Math.sign(turnX) * snapAngle;

            // Rotate the player around the headset position
            player.position.sub(headBefore);

            player.position.applyAxisAngle(
                player.up,
                angle
            );

            player.position.add(headBefore);

            player.rotation.y += angle;

            canTurn = false;
        }

        // Require the joystick to return to center
        // before allowing another turn
        if (Math.abs(turnX) < 0.3) {
            canTurn = true;
        }


        /**
         * Keep the player within the floor area
         */

        player.position.x = THREE.MathUtils.clamp(
            player.position.x, -8, 8
        );

        player.position.z = THREE.MathUtils.clamp(
            player.position.z, -8, 8
        );

        player.updateMatrixWorld(true);
    }


    return {
        player,
        update
    };
}