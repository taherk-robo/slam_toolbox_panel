#!/usr/bin/env bash
set -e

echo "Installing dependencies..."
npm install

echo "Installing Foxglove extension locally..."
npm run local-install

echo ""
echo "✅ Done."
echo "Next:"
echo "1) Restart Foxglove Desktop"
echo "2) Add panel → SLAM Toolbox"
echo "3) Start foxglove_bridge: ros2 launch foxglove_bridge foxglove_bridge_launch.xml port:=8765"
