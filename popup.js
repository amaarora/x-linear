document.addEventListener('DOMContentLoaded', async () => {
  const settings = await chrome.storage.sync.get(['linearApiKey', 'linearTeamId']);

  if (settings.linearApiKey) {
    document.getElementById('apiKey').value = settings.linearApiKey;
  }
  if (settings.linearTeamId) {
    document.getElementById('teamId').value = settings.linearTeamId;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url || '';

  if (!url.includes('x.com')) {
    showStatus('Not on X - navigate to a tweet first', 'error');
    document.getElementById('saveBtn').disabled = true;
  } else if (!settings.linearApiKey || !settings.linearTeamId) {
    showStatus('Configure your Linear API key and Team ID below', 'info');
    document.getElementById('settingsContent').classList.add('show');
    document.getElementById('toggleSettings').textContent = 'Hide';
  }
});

document.getElementById('toggleSettings').addEventListener('click', () => {
  const content = document.getElementById('settingsContent');
  const toggle = document.getElementById('toggleSettings');

  if (content.classList.contains('show')) {
    content.classList.remove('show');
    toggle.textContent = 'Show';
  } else {
    content.classList.add('show');
    toggle.textContent = 'Hide';
  }
});

document.getElementById('saveSettings').addEventListener('click', async () => {
  const apiKey = document.getElementById('apiKey').value.trim();
  const teamId = document.getElementById('teamId').value.trim();

  if (!apiKey || !teamId) {
    showStatus('Please fill in both API key and Team ID', 'error');
    return;
  }

  await chrome.storage.sync.set({
    linearApiKey: apiKey,
    linearTeamId: teamId
  });

  showStatus('Settings saved!', 'success');
});

document.getElementById('saveBtn').addEventListener('click', async () => {
  const settings = await chrome.storage.sync.get(['linearApiKey', 'linearTeamId']);

  if (!settings.linearApiKey || !settings.linearTeamId) {
    showStatus('Please configure your Linear API key and Team ID first', 'error');
    document.getElementById('settingsContent').classList.add('show');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const tweetUrl = tab.url;
  const pageTitle = tab.title || 'Tweet';
  const tweetTitle = extractTweetTitle(pageTitle, tweetUrl);

  showStatus('Saving to Linear...', 'saving');
  document.getElementById('saveBtn').disabled = true;

  let tweetContent = '';
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractTweetContent
    });
    tweetContent = results[0]?.result || '';
  } catch (error) {
    console.error('Failed to extract tweet content:', error);
  }

  try {
    const result = await createLinearIssue(
      settings.linearApiKey,
      settings.linearTeamId,
      tweetTitle,
      tweetUrl,
      tweetContent
    );

    if (result.success) {
      showStatus(`✓ Saved! <a href="${result.issueUrl}" target="_blank">Issue: ${result.issueId}</a>`, 'success');
    } else {
      showStatus(`Error: ${result.error}`, 'error');
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, 'error');
  }

  document.getElementById('saveBtn').disabled = false;
});

function extractTweetTitle(pageTitle, url) {
  let title = pageTitle
    .replace(' on X:', ':')
    .replace(' on Twitter:', ':')
    .replace(/["]/g, "'");

  if (title.length > 100) {
    title = title.substring(0, 97) + '...';
  }

  return title || 'Tweet to read';
}

function extractTweetContent() {
  try {
    const article = document.querySelector('article[data-testid="tweet"]');
    if (!article) return '';

    const tweetTextDiv = article.querySelector('[data-testid="tweetText"]');
    if (!tweetTextDiv) return '';

    function extractTextFromNode(node) {
      let text = '';
      node.childNodes.forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          text += child.textContent;
        } else if (child.nodeName === 'BR') {
          text += '\n';
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          text += extractTextFromNode(child);
        }
      });
      return text;
    }

    return extractTextFromNode(tweetTextDiv).trim();
  } catch (error) {
    console.error('Error extracting tweet:', error);
    return '';
  }
}

async function getTeamUUID(apiKey, teamKey) {
  if (teamKey.includes('-') && teamKey.length > 20) {
    return teamKey;
  }

  const query = `
    query GetTeams {
      teams {
        nodes {
          id
          key
          name
        }
      }
    }
  `;

  const response = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': apiKey
    },
    body: JSON.stringify({ query })
  });

  const data = await response.json();

  if (data.errors) {
    throw new Error(data.errors[0].message);
  }

  const teams = data.data?.teams?.nodes || [];
  const team = teams.find(t => t.key.toLowerCase() === teamKey.toLowerCase());

  if (!team) {
    throw new Error(`Team "${teamKey}" not found. Available: ${teams.map(t => t.key).join(', ')}`);
  }

  return team.id;
}

async function createLinearIssue(apiKey, teamKey, title, url, tweetContent) {
  const teamId = await getTeamUUID(apiKey, teamKey);

  const query = `
    mutation CreateIssue($input: IssueCreateInput!) {
      issueCreate(input: $input) {
        success
        issue {
          id
          identifier
          url
        }
      }
    }
  `;

  let description = `**Source:** ${url}\n\n---\n\n`;
  if (tweetContent) {
    description += `${tweetContent}\n\n`;
  }
  description += `*Saved from X*`;

  const response = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': apiKey
    },
    body: JSON.stringify({
      query,
      variables: {
        input: {
          teamId: teamId,
          title: title,
          description: description
        }
      }
    })
  });

  const data = await response.json();

  if (data.errors) {
    return { success: false, error: data.errors[0].message };
  }

  if (data.data?.issueCreate?.success) {
    return {
      success: true,
      issueId: data.data.issueCreate.issue.identifier,
      issueUrl: data.data.issueCreate.issue.url
    };
  }

  return { success: false, error: 'Unknown error' };
}

function showStatus(message, type) {
  const status = document.getElementById('status');
  status.innerHTML = message;
  status.className = `status ${type}`;
}
