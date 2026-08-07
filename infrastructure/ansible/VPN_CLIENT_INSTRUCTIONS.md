# VPN Connection Instructions for Developers

## Overview

This guide will help you connect to the company VPN using your personalized OpenVPN configuration file (`.ovpn`). Each developer receives a unique `.ovpn` file that contains all the necessary certificates and configuration to securely connect to our private network.

## Prerequisites

- You should have received a `.ovpn` file named after your username (e.g., `mps.ovpn`, `santosh.ovpn`, `michael.ovpn`)
- Administrative privileges on your local machine to install VPN software

## Step 1: Install OpenVPN Client

### Windows

1. Download OpenVPN Connect from: <https://openvpn.net/client-connect-vpn-for-windows/>
2. Run the installer as Administrator
3. Follow the installation wizard

### macOS

1. Download Tunnelblick from: <https://tunnelblick.net/downloads.html>
2. Open the `.dmg` file and drag Tunnelblick to Applications
3. Launch Tunnelblick and follow the setup instructions

Alternative: You can also use OpenVPN Connect for macOS from the App Store

### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install openvpn
```

### Linux (CentOS/RHEL)

```bash
sudo yum install openvpn
# or for newer versions
sudo dnf install openvpn
```

## Step 2: Import Your Configuration

### Windows (OpenVPN Connect)

1. Open OpenVPN Connect
2. Click the "+" button or "Import Profile"
3. Select "File" and browse to your `.ovpn` file
4. Click "Add" to import the profile

### macOS (Tunnelblick)

1. Double-click your `.ovpn` file
2. Tunnelblick will ask if you want to install the configuration
3. Choose "Only me" (recommended) or "All users"
4. Enter your admin password when prompted

### Linux (Command Line)

1. Copy your `.ovpn` file to `/etc/openvpn/client/`

```bash
sudo cp your-username.ovpn /etc/openvpn/client/
```

2. Connect using:

```bash
sudo openvpn --config /etc/openvpn/client/your-username.ovpn
```

## Step 3: Connect to VPN

### Windows/macOS (GUI clients)

1. Open your OpenVPN client
2. Find your imported profile
3. Click "Connect" or toggle the connection switch
4. Wait for the connection to establish (you should see a "Connected" status)

### Linux (Command Line)

```bash
sudo openvpn --config your-username.ovpn
```

For background operation:

```bash
sudo systemctl enable openvpn-client@your-username
sudo systemctl start openvpn-client@your-username
```

## Verifying Your Connection

Once connected, verify your VPN is working:

1. **Check your IP address:**
   - Visit <https://whatismyipaddress.com/>
   - Your IP should show the VPN server's IP, not your local ISP IP

2. **Test internal resources:**
   - Try accessing internal company resources
   - Ping internal servers (if you know their IPs)

3. **Check connection status:**
   - Your VPN client should show "Connected" status
   - Look for the VPN icon in your system tray (Windows/macOS)

## Troubleshooting

### Connection Fails

- **Check internet connection:** Ensure you have a stable internet connection
- **Firewall issues:** Make sure your firewall allows OpenVPN traffic (usually UDP port 1194)
- **Certificate expiry:** Contact the infrastructure team if you get certificate errors

### Cannot Access Internal Resources

- **DNS issues:** Try flushing your DNS cache:
  - Windows: `ipconfig /flushdns`
  - macOS: `sudo dscacheutil -flushcache`
  - Linux: `sudo systemctl restart systemd-resolved`
- **Routing issues:** Restart your VPN connection

### Slow Connection

- **Try different servers:** If multiple server configurations are available
- **Check background applications:** Pause any heavy downloads or streaming
- **Protocol issues:** Some networks block UDP; try TCP if available

### Connection Drops Frequently

- **Power management:** Disable power management for your network adapter
- **Keep-alive settings:** Most `.ovpn` files include keep-alive settings
- **Network switching:** Reconnect when switching between WiFi networks

## Security Best Practices

1. **Keep your .ovpn file secure:**
   - Never share your `.ovpn` file with others
   - Store it in a secure location
   - Delete old configurations when you receive new ones

2. **Use VPN responsibly:**
   - Only connect when you need access to company resources
   - Disconnect when not needed to preserve bandwidth
   - Don't use company VPN for personal activities

3. **Report issues:**
   - Contact the infrastructure team if you suspect your credentials are compromised
   - Report any suspicious network activity

## Getting Help

If you encounter issues not covered in this guide:

1. **Check logs:**
   - Windows: Check Event Viewer or OpenVPN Connect logs
   - macOS: Check Tunnelblick logs in the Details tab
   - Linux: Check `/var/log/openvpn/` or use `journalctl -u openvpn-client@your-username`

2. **Contact support:**
   - Reach out to the infrastructure team with:
     - Your operating system and version
     - VPN client version
     - Error messages or log excerpts
     - Steps you've already tried

3. **Certificate renewal:**
   - Certificates may expire periodically
   - You'll receive a new `.ovpn` file when renewal is needed
   - Remove old configurations and import the new one

## Auto-Connect Configuration (Optional)

### Windows

- OpenVPN Connect can be configured to start with Windows
- Enable "Launch on Windows startup" in settings

### macOS

- Tunnelblick can auto-connect when available
- Check "Connect when Tunnelblick launches" in configuration settings

### Linux

- Use systemd to enable auto-start:

```bash
sudo systemctl enable openvpn-client@your-username
```

---

**Last Updated:** $(date '+%Y-%m-%d')
**Infrastructure Team Contact:** [Add your team's contact information]

> **Note:** This configuration provides access to company internal resources. Use responsibly and in accordance with company IT policies.
