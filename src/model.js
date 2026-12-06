import * as THREE from "three";

import {
    GLTFLoader
} from "three/addons/loaders/GLTFLoader.js";


export function loadModel(
    scene,
    path,
    position = new THREE.Vector3(0, 0, -3),
    targetSize = 2
) {

    const loader = new GLTFLoader();

    // Use the correct path for Vite and GitHub Pages
    const modelPath = import.meta.env.BASE_URL + path;


    loader.load(

        modelPath,

        // Called when the model finishes loading
        (gltf) => {

            const model = gltf.scene;
            model.rotation.y += Math.PI; // house facing us


            /**
             * Automatically scale the model
             */

            const boundingBox =
                new THREE.Box3().setFromObject(model);

            const size = new THREE.Vector3();

            boundingBox.getSize(size);

            const largestDimension = Math.max(
                size.x,
                size.y,
                size.z
            );

            if (largestDimension > 0) {

                const scale = targetSize / largestDimension;

                model.scale.multiplyScalar(scale);
            }


            /**
             * Center the model and place it on the floor
             */

            model.updateMatrixWorld(true);

            boundingBox.setFromObject(model);

            const center = new THREE.Vector3();

            boundingBox.getCenter(center);

            model.position.x += position.x - center.x;

            model.position.y += position.y - boundingBox.min.y;

            model.position.z += position.z - center.z;


            /**
             * Enable shadows for the model
             */

            model.traverse((child) => {

                if (child.isMesh) {

                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });


            // Add the model to the scene
            scene.add(model);

            console.log("Model loaded successfully!");
        },


        // Called while the model is loading
        (progress) => {

            if (progress.total > 0) {

                const percent =
                    (progress.loaded / progress.total) * 100;

                console.log(`Loading model: ${percent.toFixed(0)}%`);
            }
        },


        // Called if an error occurs
        (error) => {

            console.error("Error loading model:", error);
        }
    );
}