import * as THREE from "three";

import { VRButton } from "three/addons/webxr/VRButton.js";

import {
    XRControllerModelFactory
} from "three/addons/webxr/XRControllerModelFactory.js";


export function setupVR(renderer, camera, scene, controls) {

    /**
     * 1. ENABLE WEBXR
     */

    renderer.xr.enabled = true;

    renderer.xr.setReferenceSpaceType("local-floor");

    renderer.xr.setFramebufferScaleFactor(0.8);

    document.body.appendChild(
        VRButton.createButton(renderer)
    );


    /**
     * 2. PLAYER RIG
     *
     * Contains the camera and controllers.
     */

    const player = new THREE.Group();

    scene.add(player);
    player.add(camera);


    /**
     * 3. SAVE DESKTOP CAMERA STATE
     */

    const desktopPosition = new THREE.Vector3();
    const desktopQuaternion = new THREE.Quaternion();
    const desktopTarget = new THREE.Vector3();


    /**
     * 4. CONTROLLER MODELS
     */

    const controllerModelFactory =
        new XRControllerModelFactory();

    for (let i = 0; i < 2; i++) {

        const controller = renderer.xr.getController(i);

        player.add(controller);

        const grip = renderer.xr.getControllerGrip(i);

        grip.add(
            controllerModelFactory.createControllerModel(grip)
        );

        player.add(grip);
    }


    /**
     * 5. MOVEMENT SETTINGS
     */

    // Walking speed in meters per second
    const movementSpeed = 1.5;

    // Rotation speed in radians per second
    const rotationSpeed = 1.2;

    // Prevent unwanted joystick movement
    const deadZone = 0.2;

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const movement = new THREE.Vector3();

    const headPosition = new THREE.Vector3();
    const headOffset = new THREE.Vector3();
    const headQuaternion = new THREE.Quaternion();

    const worldUp = new THREE.Vector3(0, 1, 0);


    /**
     * 6. ENTERING VR
     */

    renderer.xr.addEventListener("sessionstart", () => {

        // Save the desktop camera
        desktopPosition.copy(camera.position);
        desktopQuaternion.copy(camera.quaternion);
        desktopTarget.copy(controls.target);

        controls.enabled = false;

        // Reset the camera for headset tracking
        camera.position.set(0, 0, 0);
        camera.quaternion.identity();

        // Starting position
        player.position.set(0, 0, 5);
        player.rotation.set(0, 0, 0);

        player.updateMatrixWorld(true);
    });


    /**
     * 7. EXITING VR
     */

    renderer.xr.addEventListener("sessionend", () => {

        // Reset the player
        player.position.set(0, 0, 0);
        player.rotation.set(0, 0, 0);

        // Restore desktop camera
        camera.position.copy(desktopPosition);
        camera.quaternion.copy(desktopQuaternion);

        controls.target.copy(desktopTarget);

        controls.enabled = true;
        controls.update();

        player.updateMatrixWorld(true);
    });


    /**
     * 8. READ CONTROLLER JOYSTICKS
     */

    function getJoystick(gamepad) {

        if (!gamepad) {
            return { x: 0, y: 0 };
        }

        // Meta Quest thumbstick axes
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
     * 9. UPDATE VR MOVEMENT
     */

    function update(deltaTime) {

        const session = renderer.xr.getSession();

        if (!session) return;

        const frame = renderer.xr.getFrame();
        const referenceSpace = renderer.xr.getReferenceSpace();

        if (!frame || !referenceSpace) return;

        // Get the headset pose directly from WebXR
        const pose = frame.getViewerPose(referenceSpace);

        if (!pose) return;


        let moveX = 0;
        let moveY = 0;
        let turnX = 0;


        /**
         * READ CONTROLLER INPUT
         */

        for (const input of session.inputSources) {

            if (!input.gamepad) continue;

            const joystick = getJoystick(input.gamepad);

            // Left controller: walking
            if (input.handedness === "left") {

                moveX = joystick.x;
                moveY = joystick.y;

            // Right controller: smooth rotation
            } else if (input.handedness === "right") {

                turnX = joystick.x;
            }
        }


        /**
         * HEADSET POSITION
         */

        const position = pose.transform.position;
        const orientation = pose.transform.orientation;

        headOffset.set(
            position.x,
            position.y,
            position.z
        );

        headQuaternion.set(
            orientation.x,
            orientation.y,
            orientation.z,
            orientation.w
        );


        /**
         * SMOOTH ROTATION
         *
         * Rotate around the headset's current position
         * instead of the center of the player rig.
         */

        if (turnX !== 0) {

            const turnAmount =
                -turnX * rotationSpeed * deltaTime;

            // Calculate the headset's current world position
            headPosition.copy(headOffset);

            headPosition.applyQuaternion(player.quaternion);
            headPosition.add(player.position);

            // Smoothly rotate the player
            player.rotation.y += turnAmount;

            // Recalculate the headset offset after rotation
            headOffset.set(
                position.x,
                position.y,
                position.z
            );

            headOffset.applyQuaternion(player.quaternion);

            // Keep the headset in the same physical location
            player.position.copy(headPosition).sub(headOffset);
        }


        /**
         * HEAD-RELATIVE MOVEMENT
         *
         * Calculate forward using the headset orientation
         * and the player's rotation exactly once.
         */

        forward.set(0, 0, -1);

        forward.applyQuaternion(headQuaternion);
        forward.applyQuaternion(player.quaternion);

        // Prevent flying when looking up or down
        forward.y = 0;

        if (forward.lengthSq() > 0.0001) {

            forward.normalize();

        } else {

            forward.set(0, 0, -1);
            forward.applyQuaternion(player.quaternion);
        }

        // Calculate the direction to the player's right
        right.crossVectors(forward, worldUp).normalize();


        /**
         * LEFT CONTROLLER MOVEMENT
         */

        movement.set(0, 0, 0);

        // Forward and backward
        // Pushing the joystick forward produces a negative Y
        movement.addScaledVector(forward, -moveY);

        // Left and right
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
         * FLOOR BOUNDARIES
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