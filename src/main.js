import "./style.css";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { setupVR } from "./vr.js";
import { loadModel } from "./model.js";

/**
 * 1. SCENE
 *
 * The scene is the 3D environment that contains
 * all of our objects, lights, and cameras.
 */

const scene = new THREE.Scene();

// Set the background color of the environment
scene.background = new THREE.Color(0xb9d9f2);

/**
 * 2. CAMERA
 *
 * The camera determines what the user can see.
 */

const camera = new THREE.PerspectiveCamera(
    75,                                     // Field of view
    window.innerWidth / window.innerHeight, // Aspect ratio
    0.1,                                    // Near clipping plane
    100                                     // Far clipping plane
);

// Position the camera using X, Y, and Z coordinates
camera.position.set(5, 3, 7);

scene.add(camera);

/**
 * 3. RENDERER
 *
 * The renderer draws the 3D scene onto the screen.
 */

const canvas = document.querySelector(".webgl");

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
});

// Set the size of the rendered image
renderer.setSize(window.innerWidth, window.innerHeight);

// Improve image quality while limiting GPU usage
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// Enable shadows
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

/**
 * 4. CAMERA CONTROLS
 *
 * Allow desktop users to rotate and zoom the camera.
 */

const controls = new OrbitControls(
    camera,
    renderer.domElement
);

controls.target.set(0, 1, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2;

controls.update();

/**
 * 5. FLOOR
 *
 * Geometry defines the shape of an object.
 * Material defines the appearance of an object.
 * Texture is an image applied to the surface.
 * A mesh combines geometry and material.
 */

// Create a texture loader
const textureLoader = new THREE.TextureLoader();

// Load the grass texture
const grassTexture = textureLoader.load(
    import.meta.env.BASE_URL + "textures/grass.jpg"
);

// Display the texture with the correct colors
grassTexture.colorSpace = THREE.SRGBColorSpace;

// Allow the texture to repeat across the floor
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;

// Repeat the texture 10 times in both directions
grassTexture.repeat.set(1, 1);

// Improve texture quality when viewed at an angle
grassTexture.anisotropy = Math.min(
    8,
    renderer.capabilities.getMaxAnisotropy()
);

// Create the floor geometry
const floorGeometry = new THREE.PlaneGeometry(20, 20);

// Apply the texture to the material
const floorMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 1,
    metalness: 0
});

// Combine the geometry and material
const floor = new THREE.Mesh(
    floorGeometry,
    floorMaterial
);

// Rotate the plane to lie horizontally
floor.rotation.x = -Math.PI / 2;

// Allow shadows to appear on the floor
floor.receiveShadow = true;

// Add the floor to the scene
scene.add(floor);

/**
 * 6. GRID AND AXES
 *
 * Visualize the 3D coordinate system.
 */

const grid = new THREE.GridHelper(
    20,
    20,
    0x667788,
    0x99aabb
);

grid.position.y = 0.005;

// Set to true to display the grid
grid.visible = false;

scene.add(grid);

// Display the X, Y, and Z axes
const axes = new THREE.AxesHelper(3);

// Set to true to display the axes
axes.visible = false;

scene.add(axes);

/**
 * 7. LIGHTING
 *
 * Ambient light illuminates the entire scene.
 * Directional light simulates light from one direction.
 */

// Ambient lighting
const ambientLight = new THREE.AmbientLight(
    0xffffff,
    0.8
);

scene.add(ambientLight);

// Directional lighting
const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
);

// Position the light above the scene
directionalLight.position.set(5, 8, 4);

// Allow the light to generate shadows
directionalLight.castShadow = true;

// Configure shadow quality
directionalLight.shadow.mapSize.set(1024, 1024);

directionalLight.shadow.camera.left = -10;
directionalLight.shadow.camera.right = 10;
directionalLight.shadow.camera.top = 10;
directionalLight.shadow.camera.bottom = -10;

directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 30;

directionalLight.shadow.normalBias = 0.02;

scene.add(directionalLight);

/**
 * 8. SPHERE
 *
 * Our first interactive 3D object.
 */

// Create the shape of the sphere
const sphereGeometry = new THREE.SphereGeometry(
    0.5, // Radius
    32,  // Width segments
    32   // Height segments
);

// Define the appearance of the sphere
const sphereMaterial = new THREE.MeshStandardMaterial({
    color: 0x3388ff,
    roughness: 0.3,
    metalness: 0.1
});

// Combine the geometry and material
const sphere = new THREE.Mesh(
    sphereGeometry,
    sphereMaterial
);

// Set the position of the sphere
sphere.position.set(-2, 0.5, 0);

// Allow the sphere to cast and receive shadows
sphere.castShadow = true;
sphere.receiveShadow = true;

// Add the sphere to the scene
scene.add(sphere);

/**
 * 9. WE DO ACTIVITY
 *
 * Create a new object using geometry,
 * material, mesh, and transformations.
 */

// Create the shape of the cube
const cubeGeometry = new THREE.BoxGeometry(
    2, // Width
    3, // Height
    1  // Depth
);

// Define the appearance of the cube
const cubeMaterial = new THREE.MeshStandardMaterial({
    color: 0xDA70D6,
    roughness: 0.5,
    metalness: 0.95
});

// Combine the geometry and material
const cube = new THREE.Mesh(
    cubeGeometry,
    cubeMaterial
);

// Position the cube in the sky
cube.position.set(2, 2.5, 0);

// Allow the cube to cast and receive shadows
cube.castShadow = true;
cube.receiveShadow = true;

// Add the cube to the scene
scene.add(cube);


/**
 * 10. OPTIONAL 3D MODEL
 *
 * Load an external GLB or GLTF model.
 * Uncomment this once you have added your model.
 */

loadModel(
    scene, // add to scene
    "models/model.glb", // model
    new THREE.Vector3(0, 0, -3), // position
    2 // size
);

/**
 * 11. VIRTUAL REALITY
 *
 * Initialize WebXR and Meta Quest 3 controller movement.
 */

const vr = setupVR(renderer, camera, scene, controls);


/**
 * 12. ANIMATION
 *
 * The animation loop continuously updates
 * and renders the scene.
 */

let previousTime = null;
let elapsedTime = 0;

function animate(time) {
    // Calculate time in seconds between frames
    const deltaTime = previousTime === null
        ? 0
        : Math.min((time - previousTime) / 1000, 0.05);

    previousTime = time;
    elapsedTime += deltaTime;

    // Animate the sphere by changing its Y position
    /*
    position.y = vertical
    0.5 - starting height so it won't touch the ground
    math.abs - ensures the sphere doesn't go below the starting height
    math.sin - creates a smooth up and down motion
    elapsedTime * 2 - controls the speed of the animation
    1.5 - peak height of the bounce
    */
    sphere.position.y =
        0.5 + Math.abs(Math.sin(elapsedTime * 2)) * 1.5;

    /**
     * YOU DO ACTIVITY
     *
     * Animate the cube so that it...
     * 
     * Sways back and forth horizontally in the sky.
     * 
     * OR
     * 
     * Rock from side to side 
     * 
     * OR
     * 
     * Slowly rotate around the vertical axis
     * 
     * OR 
     * 
     * Combine all three of the above animations!
     */

    cube.position.x =
        2 + Math.sin(elapsedTime * 2) * 1.5;

    // Rock from side to side
    cube.rotation.z =
        Math.sin(elapsedTime * 2) * 0.25;

    // Slowly rotate around the vertical axis
    cube.rotation.y = elapsedTime * 0.5;

    // Update VR movement or desktop camera controls
    if (renderer.xr.isPresenting) {
        vr.update(deltaTime);
    } else {
        controls.update();
    }

    // Draw the updated scene
    renderer.render(scene, camera);
}

// Start the animation loop
renderer.setAnimationLoop(animate);


/**
 * 13. WINDOW RESIZING
 *
 * Update the camera and renderer when
 * the browser window changes size.
 */

window.addEventListener("resize", () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );
});

// NOTES:
 //     // Sway from left to right
    // cube.position.x =
    //     2 + Math.sin(elapsedTime * 2) * 1.5;

    // // Rock from side to side
    // cube.rotation.z =
    //     Math.sin(elapsedTime * 2) * 0.25;

    // // Slowly rotate around the vertical axis
    // cube.rotation.y = elapsedTime * 0.5;