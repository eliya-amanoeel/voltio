# Voltio on Proxmox (LXC 102)

What Voltio needs **on top of** the homelab runbook `add-a-site.md` (private
repo). Follow the runbook with CT ID `102`, hostname `voltio`, with
these differences:

- **Step 4:** use [`Caddyfile`](Caddyfile) from this folder instead of amaeli's.
- **After step 5:** do the form service steps below **before** running the
  workflow.
- **Step 6:** the workflow already exists: `.github/workflows/deploy-linux.yml`.

| File here | Goes to |
|---|---|
| `Caddyfile` | `/etc/caddy/Caddyfile` |
| `voltio-form.service` | `/etc/systemd/system/voltio-form.service` |

## Form service (container, as root)

### 1. ASP.NET Core runtime, from Microsoft's repository

```bash
curl -sSLo /tmp/ms.deb https://packages.microsoft.com/config/debian/13/packages-microsoft-prod.deb
dpkg -i /tmp/ms.deb && rm /tmp/ms.deb
apt update && apt install -y aspnetcore-runtime-10.0
dotnet --list-runtimes          # must list Microsoft.AspNetCore.App 10.0.x
```

Let `unattended-upgrades` patch the runtime too:

```bash
cat > /etc/apt/apt.conf.d/52unattended-upgrades-microsoft <<'EOF'
// Let unattended-upgrades apply .NET security updates from Microsoft's repository.
Unattended-Upgrade::Origins-Pattern {
    "site=packages.microsoft.com";
};
EOF
unattended-upgrade --dry-run --debug 2>&1 | grep -i "allowed origins"   # must include site=packages.microsoft.com
```

### 2. Service user, folders, password

```bash
useradd --system --no-create-home --shell /usr/sbin/nologin voltio-form
mkdir -p /opt/voltio-form /etc/voltio-form
chown runner:runner /opt/voltio-form

# Typed, not pasted into a command line, so it stays out of shell history.
read -rsp "One.com SMTP password: " P && echo
printf 'Smtp__Password=%s\n' "$P" > /etc/voltio-form/env && unset P
chown root:voltio-form /etc/voltio-form/env && chmod 640 /etc/voltio-form/env
```

The password never goes into the repo, GitHub or the web root.

### 3. systemd unit and restart permission for the runner

Copy `voltio-form.service` to `/etc/systemd/system/`, then:

```bash
systemctl daemon-reload && systemctl enable voltio-form

apt install -y sudo    # not in the Debian 13 LXC template
echo 'runner ALL=(root) NOPASSWD: /usr/bin/systemctl restart voltio-form' > /etc/sudoers.d/runner-voltio-form
chmod 440 /etc/sudoers.d/runner-voltio-form && visudo -cf /etc/sudoers.d/runner-voltio-form
```

It won't start until the first workflow run has put the app in `/opt/voltio-form`.

### 4. Run the workflow, then test from the Mac

**Actions → Build & Deploy (Proxmox) → Run workflow.**

Replace `CONTAINER_IP` with the container's LAN address. No comments in the block: the Mac's shell (zsh) would pass
them on to the commands. What each line should print is in the table below it.

```bash
H=http://CONTAINER_IP
curl -s -o /dev/null -w "home:      %{http_code}\n" $H/
curl -s -o /dev/null -w "page:      %{http_code}\n" $H/tjanster
curl -s -o /dev/null -w "slash:     %{http_code} %{redirect_url}\n" $H/tjanster/
curl -s -o /dev/null -w "unknown:   %{http_code}\n" $H/does-not-exist
curl -s -o /dev/null -w "form GET:  %{http_code}\n" $H/send.ashx
curl -s -H 'Accept: application/json' $H/send.ashx -d firstName=a; echo
head -c 200000 /dev/zero | curl -s -o /dev/null -w "too big:   %{http_code}\n" \
  -H 'Content-Type: application/x-www-form-urlencoded' --data-binary @- $H/send.ashx
```

| Check | Should print |
|---|---|
| The home page | `home:      200` |
| Another page | `page:      200` |
| The same with a slash at the end | `slash:     301 http://CONTAINER_IP/tjanster` |
| An address that does not exist | `unknown:   404` |
| The form's address, opened | `form GET:  302` |
| An empty message | `{"ok":false}` |
| Too much | `too big:   413` |

The `{"ok":false}` post counts as one of the 5 messages an hour each visitor may send.

Then send one real message through the form on `http://CONTAINER_IP/kontakt`
and check it arrives in `info@voltioel.se`, with Reply-To set to the address you
entered: reply to it, and see that the reply arrives there.

Errors go to the journal: `journalctl -u voltio-form -n 50`. It holds no names, addresses or messages.

## Changing the `Caddyfile` later (from the Mac, in this repo)

The Caddyfile is copied by hand, so a change to it here reaches the container only this way:

```bash
ssh root@CONTAINER_IP 'cp /etc/caddy/Caddyfile /root/Caddyfile.old'
scp deploy/Caddyfile root@CONTAINER_IP:/etc/caddy/Caddyfile
ssh root@CONTAINER_IP 'caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy'
```

Then run the checks in step 4. To go back, copy `/root/Caddyfile.old` over it and reload again.

**The form service counts messages by the address this Caddyfile passes on.** Without it every visitor looks like
`edge`, and all share the same 5 messages an hour.

## Deploying the move to Astro (once, from the Mac, in this repo)

The site before the move and the one after it need different Caddyfiles. The old Caddyfile shows the new site's home
page at every other address, and the new one answers 404 for the old site's pages. So the new Caddyfile waits on the
container, checked, and goes in as soon as the workflow is done.

1. Keep what runs today, and put the new Caddyfile beside the old:

   ```bash
   ssh root@CONTAINER_IP 'cp /etc/caddy/Caddyfile /root/Caddyfile.old && cp -a /var/www/voltio /root/voltio-site.old && cp -a /opt/voltio-form /root/voltio-form.old'
   scp deploy/Caddyfile root@CONTAINER_IP:/root/Caddyfile.new
   ssh root@CONTAINER_IP 'caddy validate --adapter caddyfile --config /root/Caddyfile.new'
   ```

2. Run the workflow, and as soon as it is green:

   ```bash
   ssh root@CONTAINER_IP 'cp /root/Caddyfile.new /etc/caddy/Caddyfile && systemctl reload caddy'
   ```

3. Run the checks in step 4 above, but wait with the real message.

4. Check that visitors are counted one by one. This sends six empty messages from the Mac, which mail nothing. The last
   number should be `429`: the Mac has used up its five for this hour.

   ```bash
   for i in 1 2 3 4 5 6; do curl -s -o /dev/null -w "%{http_code} " -H 'Accept: application/json' https://voltioel.se/send.ashx -d firstName=a; done; echo
   ```

   Now send the real message from a phone on mobile data, on `https://voltioel.se/kontakt`. It must be sent and arrive.
   If it is refused, all visitors are counted as one. The Mac must not be on the phone's hotspot, or the two are the
   same visitor.

To go back to the site as it was:

```bash
ssh root@CONTAINER_IP 'rsync -a --delete /root/voltio-site.old/ /var/www/voltio/ && rsync -a --delete /root/voltio-form.old/ /opt/voltio-form/ && systemctl restart voltio-form && cp /root/Caddyfile.old /etc/caddy/Caddyfile && systemctl reload caddy'
```

When the new site has proved itself, remove the copies in `/root`, the runner's old `build` and `site` folders in
`/home/runner/actions-runner/_work/voltio/voltio/`, and this section.

## Changing `voltio-form.service` later (container, as root)

The unit is copied by hand, so a change to it here reaches the container only
this way. Keep the old one until the new one works:

```bash
cp /etc/systemd/system/voltio-form.service /root/voltio-form.service.old
# copy the new voltio-form.service to /etc/systemd/system/, then:
systemctl daemon-reload && systemctl restart voltio-form
systemctl is-active voltio-form                  # active
journalctl -u voltio-form -n 20                  # no errors
systemd-analyze security voltio-form | tail -1   # the overall exposure score
```

Then send one real message through the form on https://voltioel.se/kontakt and
check it arrives, as in step 4. If the service does not start or the message
does not arrive, put the old unit back
(`cp /root/voltio-form.service.old /etc/systemd/system/voltio-form.service`)
and run `daemon-reload` and `restart` again.
