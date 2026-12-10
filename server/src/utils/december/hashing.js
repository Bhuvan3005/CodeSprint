const problem = require('./editorial');

module.exports = [
  problem(217, 'Contains Duplicate', 'contains-duplicate', 'Hash set',
    'A duplicate is a value that has already appeared in the prefix.',
    'Keep a set of values seen so far. If insertion fails because the current value is already present, return true immediately. If the scan ends, every value was unique.',
    'O(n) expected', 'O(n)',
    `bool containsDuplicate(vector<int>& nums) {
    unordered_set<int> seen;
    for (int x : nums) {
        if (!seen.insert(x).second) return true;
    }
    return false;
}`,
    `public boolean containsDuplicate(int[] nums) {
    Set<Integer> seen = new HashSet<>();
    for (int x : nums) {
        if (!seen.add(x)) return true;
    }
    return false;
}`,
    `def containsDuplicate(self, nums: List[int]) -> bool:
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False`),
  problem(242, 'Valid Anagram', 'valid-anagram', 'Character counts',
    'Anagrams have identical character multiplicities, regardless of order.',
    'Reject different lengths. Count characters from the first string and subtract counts for the second. The two strings are anagrams exactly when every bucket ends at zero. The problem uses 26 lowercase letters.',
    'O(n)', 'O(1)',
    `bool isAnagram(string s, string t) {
    if (s.size() != t.size()) return false;
    array<int, 26> balance{};
    for (char ch : s) ++balance[ch - 'a'];
    for (char ch : t) --balance[ch - 'a'];
    for (int count : balance) if (count != 0) return false;
    return true;
}`,
    `public boolean isAnagram(String s, String t) {
    if (s.length() != t.length()) return false;
    int[] balance = new int[26];
    for (int i = 0; i < s.length(); i++) balance[s.charAt(i) - 'a']++;
    for (int i = 0; i < t.length(); i++) balance[t.charAt(i) - 'a']--;
    for (int count : balance) if (count != 0) return false;
    return true;
}`,
    `def isAnagram(self, s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    balance = [0] * 26
    for ch in s:
        balance[ord(ch) - ord('a')] += 1
    for ch in t:
        balance[ord(ch) - ord('a')] -= 1
    return not any(balance)`),
  problem(1, 'Two Sum', 'two-sum', 'Complement lookup',
    'For a value x, the only possible partner is target − x.',
    'Scan from left to right. Before inserting the current value and index, look up its complement among earlier values. This guarantees two distinct indices and handles repeated values, such as two 3s for target 6.',
    'O(n) expected', 'O(n)',
    `vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < nums.size(); ++i) {
        auto match = seen.find(target - nums[i]);
        if (match != seen.end()) return {match->second, i};
        seen[nums[i]] = i;
    }
    return {};
}`,
    `public int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        Integer match = seen.get(target - nums[i]);
        if (match != null) return new int[]{match, i};
        seen.put(nums[i], i);
    }
    return new int[0];
}`,
    `def twoSum(self, nums: List[int], target: int) -> List[int]:
    seen = {}
    for i, value in enumerate(nums):
        complement = target - value
        if complement in seen:
            return [seen[complement], i]
        seen[value] = i
    return []`),
  problem(383, 'Ransom Note', 'ransom-note', 'Count and consume',
    'Each magazine character can supply at most one matching note character.',
    'Count the available lowercase letters. Consume one count per note character. A negative count means the note needs more copies of that letter than the magazine supplies.',
    'O(m + n)', 'O(1)',
    `bool canConstruct(string ransomNote, string magazine) {
    array<int, 26> remaining{};
    for (char ch : magazine) ++remaining[ch - 'a'];
    for (char ch : ransomNote) if (--remaining[ch - 'a'] < 0) return false;
    return true;
}`,
    `public boolean canConstruct(String ransomNote, String magazine) {
    int[] remaining = new int[26];
    for (int i = 0; i < magazine.length(); i++) remaining[magazine.charAt(i) - 'a']++;
    for (int i = 0; i < ransomNote.length(); i++) {
        if (--remaining[ransomNote.charAt(i) - 'a'] < 0) return false;
    }
    return true;
}`,
    `def canConstruct(self, ransomNote: str, magazine: str) -> bool:
    remaining = [0] * 26
    for ch in magazine:
        remaining[ord(ch) - ord('a')] += 1
    for ch in ransomNote:
        i = ord(ch) - ord('a')
        remaining[i] -= 1
        if remaining[i] < 0:
            return False
    return True`),
  problem(169, 'Majority Element', 'majority-element', 'Boyer–Moore voting',
    'Canceling pairs of different values cannot eliminate a value that occurs more than half the time.',
    'Track a candidate and a balance of its unmatched votes. Choose the current value when the balance is zero. Increase the balance on a match and decrease it otherwise. The guaranteed majority survives these cancellations.',
    'O(n)', 'O(1)',
    `int majorityElement(vector<int>& nums) {
    int candidate = 0, votes = 0;
    for (int x : nums) {
        if (votes == 0) candidate = x;
        votes += x == candidate ? 1 : -1;
    }
    return candidate;
}`,
    `public int majorityElement(int[] nums) {
    int candidate = 0, votes = 0;
    for (int x : nums) {
        if (votes == 0) candidate = x;
        votes += x == candidate ? 1 : -1;
    }
    return candidate;
}`,
    `def majorityElement(self, nums: List[int]) -> int:
    candidate = votes = 0
    for x in nums:
        if votes == 0:
            candidate = x
        votes += 1 if x == candidate else -1
    return candidate`),
  problem(205, 'Isomorphic Strings', 'isomorphic-strings', 'Bidirectional mapping',
    'The character mapping must be consistent and one-to-one.',
    'For each aligned pair, check the forward and backward maps before recording it. The forward check prevents one source character mapping to multiple targets. The reverse check prevents two sources mapping to the same target.',
    'O(n) expected', 'O(k), where k is the alphabet size',
    `bool isIsomorphic(string s, string t) {
    if (s.size() != t.size()) return false;
    unordered_map<char, char> forward, backward;
    for (int i = 0; i < s.size(); ++i) {
        char a = s[i], b = t[i];
        if ((forward.count(a) && forward[a] != b) ||
            (backward.count(b) && backward[b] != a)) return false;
        forward[a] = b;
        backward[b] = a;
    }
    return true;
}`,
    `public boolean isIsomorphic(String s, String t) {
    if (s.length() != t.length()) return false;
    Map<Character, Character> forward = new HashMap<>(), backward = new HashMap<>();
    for (int i = 0; i < s.length(); i++) {
        char a = s.charAt(i), b = t.charAt(i);
        if (forward.getOrDefault(a, b) != b || backward.getOrDefault(b, a) != a) return false;
        forward.put(a, b);
        backward.put(b, a);
    }
    return true;
}`,
    `def isIsomorphic(self, s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    forward, backward = {}, {}
    for a, b in zip(s, t):
        if forward.get(a, b) != b or backward.get(b, a) != a:
            return False
        forward[a], backward[b] = b, a
    return True`),
  problem(49, 'Group Anagrams', 'group-anagrams', 'Sorted signature',
    'Sorting a word removes ordering differences and preserves its letters.',
    'Use a sorted copy of each word as its key. Append the original word to that key’s group. Two words share a key exactly when they have the same character multiplicities. Return the groups in any order.',
    'O(n · k log k), where k is the maximum word length', 'O(n · k) including groups and keys',
    `vector<vector<string>> groupAnagrams(vector<string>& strs) {
    unordered_map<string, vector<string>> groups;
    for (const auto& word : strs) {
        string key = word;
        sort(key.begin(), key.end());
        groups[key].push_back(word);
    }
    vector<vector<string>> result;
    for (auto& entry : groups) result.push_back(move(entry.second));
    return result;
}`,
    `public List<List<String>> groupAnagrams(String[] strs) {
    Map<String, List<String>> groups = new HashMap<>();
    for (String word : strs) {
        char[] letters = word.toCharArray();
        Arrays.sort(letters);
        groups.computeIfAbsent(new String(letters), key -> new ArrayList<>()).add(word);
    }
    return new ArrayList<>(groups.values());
}`,
    `def groupAnagrams(self, strs: List[str]) -> List[List[str]]:
    groups = {}
    for word in strs:
        key = ''.join(sorted(word))
        groups.setdefault(key, []).append(word)
    return list(groups.values())`),
  problem(347, 'Top K Frequent Elements', 'top-k-frequent-elements', 'Frequency buckets',
    'A value appears at most n times, so each count can act as an array index.',
    'Count occurrences with a map. Put each distinct value into the bucket indexed by its count. Walk buckets from highest to lowest and collect the first k values. Empty buckets cost one step each and each distinct value appears in one bucket.',
    'O(n) expected', 'O(n)',
    `vector<int> topKFrequent(vector<int>& nums, int k) {
    unordered_map<int, int> counts;
    for (int x : nums) ++counts[x];
    vector<vector<int>> buckets(nums.size() + 1);
    for (const auto& entry : counts) buckets[entry.second].push_back(entry.first);
    vector<int> result;
    for (int i = nums.size(); i > 0; --i) {
        for (int x : buckets[i]) {
            result.push_back(x);
            if (result.size() == k) return result;
        }
    }
    return result;
}`,
    `public int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> counts = new HashMap<>();
    for (int x : nums) counts.merge(x, 1, Integer::sum);
    List<List<Integer>> buckets = new ArrayList<>();
    for (int i = 0; i <= nums.length; i++) buckets.add(new ArrayList<>());
    counts.forEach((value, count) -> buckets.get(count).add(value));
    int[] result = new int[k];
    int size = 0;
    for (int i = nums.length; i > 0; i--) {
        for (int x : buckets.get(i)) {
            result[size++] = x;
            if (size == k) return result;
        }
    }
    return result;
}`,
    `def topKFrequent(self, nums: List[int], k: int) -> List[int]:
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
    buckets = [[] for _ in range(len(nums) + 1)]
    for value, count in counts.items():
        buckets[count].append(value)
    result = []
    for count in range(len(nums), 0, -1):
        for value in buckets[count]:
            result.append(value)
            if len(result) == k:
                return result
    return result`),
  problem(128, 'Longest Consecutive Sequence', 'longest-consecutive-sequence', 'Expand from sequence starts',
    'Only the smallest member of a run has no predecessor in the set.',
    'Deduplicate values with a set. Expand from x only if x − 1 is missing, then count consecutive successors. Each value is visited by at most one expansion, even when the input contains duplicates.',
    'O(n) expected', 'O(n)',
    `int longestConsecutive(vector<int>& nums) {
    unordered_set<int> values(nums.begin(), nums.end());
    int best = 0;
    for (int x : values) {
        if (values.count(x - 1)) continue;
        int end = x;
        while (values.count(end + 1)) ++end;
        best = max(best, end - x + 1);
    }
    return best;
}`,
    `public int longestConsecutive(int[] nums) {
    Set<Integer> values = new HashSet<>();
    for (int x : nums) values.add(x);
    int best = 0;
    for (int x : values) {
        if (values.contains(x - 1)) continue;
        int end = x;
        while (values.contains(end + 1)) end++;
        best = Math.max(best, end - x + 1);
    }
    return best;
}`,
    `def longestConsecutive(self, nums: List[int]) -> int:
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 in values:
            continue
        end = x
        while end + 1 in values:
            end += 1
        best = max(best, end - x + 1)
    return best`),
  problem(560, 'Subarray Sum Equals K', 'subarray-sum-equals-k', 'Prefix sum frequencies',
    'A subarray ending at the current position sums to k when its preceding prefix equals currentPrefix − k.',
    'Seed the map with one empty prefix of sum zero. For each new prefix, add the frequency of currentPrefix − k to the answer before recording the current prefix. This counts every valid start and excludes empty subarrays. Negative values are handled without a sliding window.',
    'O(n) expected', 'O(n)',
    `int subarraySum(vector<int>& nums, int k) {
    unordered_map<int, int> counts{{0, 1}};
    int sum = 0, result = 0;
    for (int x : nums) {
        sum += x;
        auto earlier = counts.find(sum - k);
        if (earlier != counts.end()) result += earlier->second;
        ++counts[sum];
    }
    return result;
}`,
    `public int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> counts = new HashMap<>();
    counts.put(0, 1);
    int sum = 0, result = 0;
    for (int x : nums) {
        sum += x;
        result += counts.getOrDefault(sum - k, 0);
        counts.merge(sum, 1, Integer::sum);
    }
    return result;
}`,
    `def subarraySum(self, nums: List[int], k: int) -> int:
    counts = {0: 1}
    prefix = result = 0
    for x in nums:
        prefix += x
        result += counts.get(prefix - k, 0)
        counts[prefix] = counts.get(prefix, 0) + 1
    return result`),
];
