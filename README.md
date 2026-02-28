# SLAM Toolbox Panel for Foxglove (ROS 2 Humble)

This repository provides a **custom Foxglove Desktop panel** that allows you to control `slam_toolbox` using ROS 2 services.

It gives you RViz-like controls inside Foxglove for:

- Pause / Resume SLAM updates
- Manual loop closure
- Clear pose graph changes
- Save map to disk
- Serialize / Deserialize SLAM state

This panel is designed for **ROS 2 Humble + slam_toolbox + Foxglove Desktop**.

---

## Table of Contents

1. [System Requirements](#1-system-requirements)
2. [Install Required Software](#2-install-required-software)
3. [Install slam_toolbox and foxglove_bridge](#3-install-slam_toolbox-and-foxglove_bridge)
4. [Install This Panel](#4-install-this-panel)
5. [Running the Full System (Step-by-Step)](#5-running-the-full-system-step-by-step)
6. [Visualizing SLAM in Foxglove](#6-visualizing-slam-in-foxglove)
7. [Using the SLAM Toolbox Panel](#7-using-the-slam-toolbox-panel)
8. [Testing Each Feature from Terminal](#8-testing-each-feature-from-terminal)
9. [Common Problems and Fixes](#9-common-problems-and-fixes)
10. [Development / Modifying the Panel](#10-development--modifying-the-panel)

---

## 1. System Requirements

| Requirement | Recommended Version |
|---|---|
| OS | Ubuntu 22.04 |
| ROS | ROS 2 Humble |
| Foxglove | Foxglove Desktop (latest) |
| Node.js | 22+ (or 20.19+) |

---

## 2. Install Required Software

### 2.1 Install ROS 2 Humble

Follow the official instructions:
https://docs.ros.org/en/humble/Installation.html

After installation, verify:

```bash
source /opt/ros/humble/setup.bash
ros2 --version
```

> **Tip:** Add `source /opt/ros/humble/setup.bash` to your `~/.bashrc` so you don't have to run it every terminal session:
> ```bash
> echo "source /opt/ros/humble/setup.bash" >> ~/.bashrc
> source ~/.bashrc
> ```

---

### 2.2 Install Foxglove Desktop

Download from: https://foxglove.dev/download

Install the `.deb` package:

```bash
sudo dpkg -i foxglove-studio-*.deb
sudo apt-get install -f   # fix any missing dependencies
```

Launch it once to verify it opens correctly before continuing.

---

### 2.3 Install Node.js (Required for Building the Panel)

Check your current version:

```bash
node -v
npm -v
```

If you do **not** have Node 22+ installed, run:

```bash
sudo apt-get update
sudo apt-get install -y curl ca-certificates
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
npm -v
```

You should see `v22.x.x`. Node.js is only required to build and install the panel — you do not need it running during operation.

---

## 3. Install slam_toolbox and foxglove_bridge

Install the required ROS 2 packages:

```bash
sudo apt update
sudo apt install -y ros-humble-slam-toolbox ros-humble-foxglove-bridge
```

Verify installation:

```bash
ros2 pkg list | grep slam_toolbox
ros2 pkg list | grep foxglove
```

Both commands should print matching package names. If nothing appears, the install failed — re-run the `apt install` step.

---

## 4. Install This Panel

### Step 1 — Clone the repository

```bash
git clone https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
cd <REPO_NAME>
```

### Step 2 — Install dependencies

```bash
npm install
```

This installs all JavaScript dependencies listed in `package.json`. It may take a minute on first run.

### Step 3 — Build and install the extension into Foxglove Desktop

```bash
npm run local-install
```

This builds the extension and copies it into:

```
~/.foxglove-studio/extensions/
```

You can verify it was installed:

```bash
ls ~/.foxglove-studio/extensions/
```

You should see a folder for this panel.

### Step 4 — Restart Foxglove Desktop

Close Foxglove completely and reopen it. The panel will now appear in the **Add Panel** menu.

---

## 5. Running the Full System (Step-by-Step)

You must start everything in the correct order. Open a separate terminal for each step.

---

### Step A — Start your robot / simulator / rosbag

Your data source must be publishing:

| Topic | Description |
|---|---|
| `/scan` | LaserScan data from LiDAR |
| `/tf` | Dynamic transforms |
| `/tf_static` | Static transforms |
| `/odom` | Odometry |

Verify topics are active:

```bash
ros2 topic list
```

If you are using a rosbag:

```bash
ros2 bag play <your_bag_file> --loop
```

---

### Step B — Start slam_toolbox

```bash
source /opt/ros/humble/setup.bash
ros2 launch slam_toolbox online_async_launch.py
```

After a few seconds, verify the SLAM services are registered:

```bash
ros2 service list | grep slam_toolbox
```

You should see all of the following:

```
/slam_toolbox/pause_new_measurements
/slam_toolbox/save_map
/slam_toolbox/serialize_map
/slam_toolbox/deserialize_map
/slam_toolbox/manual_loop_closure
/slam_toolbox/clear_changes
```

> If services are missing, slam_toolbox did not start correctly. Check the terminal for error messages.

---

### Step C — Start Foxglove Bridge

```bash
source /opt/ros/humble/setup.bash
ros2 launch foxglove_bridge foxglove_bridge_launch.xml port:=8765
```

You should see output like:

```
[foxglove_bridge]: WebSocket server listening on port 8765
```

---

## 6. Visualizing SLAM in Foxglove

### Step 1 — Connect Foxglove to ROS

Open Foxglove Desktop:

1. Click **Open Connection**
2. Select **Foxglove WebSocket**
3. Enter URL: `ws://localhost:8765`
4. Click **Open**

---

### Step 2 — Add a 3D Panel

1. Click **Add Panel** → select **3D**
2. In the panel settings, set **Fixed frame** to `map`
3. Add the following topics to visualize:

| Topic | What it shows |
|---|---|
| `/tf` | Robot and sensor transforms |
| `/tf_static` | Static frame transforms |
| `/map` | Occupancy grid map |
| `/scan` | Live laser scan points |
| `/slam_toolbox/graph_visualization` | Pose graph nodes and edges |

You should now see laser scans and the map building in real time as your robot moves.

---

### Step 3 — Add the SLAM Toolbox Panel

1. Click **Add Panel**
2. Scroll down and select **SLAM Toolbox**

The panel will appear with control buttons. Make sure slam_toolbox and foxglove_bridge are both running before using any buttons.

---

## 7. Using the SLAM Toolbox Panel

---

### Pause / Resume

**What it does:**
Stops or resumes integrating new laser scan measurements into SLAM. The robot continues moving, but the map will not update while paused.

**When to use:**
- Pause when you need to manually reposition the robot
- Pause to freeze the map before saving
- Resume to continue normal mapping

**Expected behavior:**
- While **paused** → map does not change even as robot moves
- While **running** → map updates as robot explores new areas

---

### Manual Loop Closure

**What it does:**
Forces slam_toolbox to immediately attempt pose graph optimization. This corrects accumulated drift by finding overlapping scan data.

**When to use:**
- After the robot returns to a previously visited location
- If the map looks slightly misaligned or drifted
- Before saving a final map

**Expected behavior:**
The pose graph should tighten up. You may see the map shift slightly as poses are corrected.

---

### Clear Changes

**What it does:**
Clears any pose graph corrections that have been applied. Does **not** restart slam_toolbox.

**When to use:**
- If a bad loop closure caused map distortion
- To reset graph adjustments without restarting the full SLAM system

---

### Save Map

**What it does:**
Writes the current occupancy grid map to disk as a YAML + PGM image pair on the machine running slam_toolbox.

**After clicking:**
Search for the output files:

```bash
find ~ -maxdepth 4 -iname "my_map*" 2>/dev/null
```

You should find `my_map.yaml` and `my_map.pgm`. These can be loaded into `map_server` for navigation.

---

### Serialize

**What it does:**
Saves the **full SLAM state** — including the pose graph, keyframes, and all accumulated scan data — to disk.

**Use case:**
Use this when you want to stop mapping and continue later from exactly where you left off.

---

### Deserialize

**What it does:**
Loads a previously serialized SLAM state from disk and resumes from that state.

**Match Type Options:**

| Value | Mode | Description |
|---|---|---|
| 0 | UNSET | Default / unspecified |
| 1 | Start at first node | Resume from beginning of graph |
| 2 | Start at given pose | Resume from a specific pose |
| 3 | Localize at pose | Localization only mode |

For most use cases, use **Match Type 1** to simply resume mapping from the saved graph.

---

## 8. Testing Each Feature from Terminal

If buttons are not working in Foxglove, you can call the services directly from the command line to confirm slam_toolbox is responding.

**Pause SLAM:**

```bash
ros2 service call /slam_toolbox/pause_new_measurements slam_toolbox/srv/Pause "{pause: true}"
```

**Resume SLAM:**

```bash
ros2 service call /slam_toolbox/pause_new_measurements slam_toolbox/srv/Pause "{pause: false}"
```

**Manual loop closure:**

```bash
ros2 service call /slam_toolbox/manual_loop_closure slam_toolbox/srv/LoopClosure "{}"
```

**Clear changes:**

```bash
ros2 service call /slam_toolbox/clear_changes slam_toolbox/srv/Clear "{}"
```

**Save map:**

```bash
ros2 service call /slam_toolbox/save_map slam_toolbox/srv/SaveMap "{name: {data: 'test_map'}}"
```

**Serialize map:**

```bash
ros2 service call /slam_toolbox/serialize_map slam_toolbox/srv/SerializePoseGraph "{filename: 'my_slam_state'}"
```

**Deserialize map:**

```bash
ros2 service call /slam_toolbox/deserialize_map slam_toolbox/srv/DeserializePoseGraph "{filename: 'my_slam_state', match_type: 1}"
```

---

## 9. Common Problems and Fixes

---

### Buttons do nothing when clicked

**Check 1:** Confirm slam_toolbox services are running:

```bash
ros2 service list | grep slam_toolbox
```

If no services appear, slam_toolbox is not running. Start it with:

```bash
ros2 launch slam_toolbox online_async_launch.py
```

**Check 2:** Confirm foxglove_bridge is running and Foxglove is connected to `ws://localhost:8765`.

---

### Resume doesn't work / service call fails

Verify the exact interface definition:

```bash
ros2 interface show slam_toolbox/srv/Pause
```

The field name must match exactly. The correct call is `{pause: false}` (not `{resume: true}`).

---

### Map is not visible in the 3D panel

- Fixed frame must be set to `map` (not `odom` or `base_link`)
- `/tf` and `/tf_static` must be publishing
- `/map` topic must exist: `ros2 topic echo /map --once`
- slam_toolbox must have received enough scan data to begin building the map

---

### SLAM Toolbox panel does not appear in Add Panel menu

Re-run the install step:

```bash
npm run local-install
```

Then **fully close and reopen** Foxglove Desktop. Simply refreshing is not sufficient.

Verify the extension exists:

```bash
ls ~/.foxglove-studio/extensions/
```

---

### `npm install` or `npm run local-install` fails

Confirm Node.js version:

```bash
node -v
```

Must be v20.19+ or v22+. If it shows v18 or below, re-install Node using the instructions in [Section 2.3](#23-install-nodejs-required-for-building-the-panel).

---

### foxglove_bridge connection refused

Confirm the bridge is running:

```bash
ros2 node list | grep foxglove
```

If not running, start it:

```bash
ros2 launch foxglove_bridge foxglove_bridge_launch.xml port:=8765
```

Also confirm nothing else is using port 8765:

```bash
sudo lsof -i :8765
```

---

### Map drift / incorrect loop closures

1. Click **Clear Changes** to reset pose graph corrections
2. If drift is severe, restart slam_toolbox and replay from the rosbag or restart the robot

---

## 10. Development / Modifying the Panel

Panel source code is in the `src/` directory.

After making changes, rebuild and reinstall:

```bash
npm run local-install
```

Then reload Foxglove Desktop to pick up the new version.

**Useful development tips:**

- Check the Foxglove **Extension Developer Tools** (View → Developer Tools) for console errors
- You can `console.log()` inside panel code and see output in the developer tools console
- Service call logic is in `src/index.tsx` (or equivalent entry file)
- To change default field values (e.g. default map name), edit the panel's state initialization

---

## Summary

This panel allows students and researchers to:

- Run `slam_toolbox` for online LiDAR-based mapping
- Visualize the map, pose graph, and laser scans live in Foxglove
- Control SLAM behavior (pause, loop closure, clear) from a GUI panel
- Save occupancy grid maps for use with `nav2`
- Serialize and deserialize full SLAM state for session continuity
- Replace the RViz-based slam_toolbox plugin workflow with a Foxglove-native experience

---

## License

MIT License — see `LICENSE` file for details.
