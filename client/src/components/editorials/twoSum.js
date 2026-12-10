export const twoSumEditorial = {
  intuition: 'For a value `x`, the only value that can pair with it is `target - x`. We need **two distinct indices**, so looking for that complement only among earlier elements prevents reusing the current element.',
  approaches: [
    {
      title: 'Brute Force',
      explanation: 'For each index `i`, check every index `j > i`. This visits each unordered pair exactly once and never reuses an index. Return the first pair whose values sum to the target.',
      time: 'O(n²)',
      space: 'O(1)',
      code: {
        cpp: `vector<int> twoSum(vector<int>& nums, int target) {
    for (int i = 0; i < nums.size(); ++i) {
        for (int j = i + 1; j < nums.size(); ++j) {
            if (nums[i] + nums[j] == target) return {i, j};
        }
    }
    return {};
}`,
        java: `int[] twoSum(int[] nums, int target) {
    for (int i = 0; i < nums.length; i++) {
        for (int j = i + 1; j < nums.length; j++) {
            if (nums[i] + nums[j] == target) return new int[]{i, j};
        }
    }
    return new int[0];
}`,
        python: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
      },
    },
    {
      title: 'Hash Map',
      explanation: 'Scan from left to right, storing each seen value and its index. Before inserting `nums[i]`, look up `target - nums[i]`. If it exists, its stored index is earlier than `i` and the two values add to the target. Checking before insertion also handles duplicates. For `[3, 3]` with target `6`, the second `3` finds the first. Each lookup and insertion takes expected constant time.',
      time: 'O(n) expected',
      space: 'O(n)',
      code: {
        cpp: `#include <unordered_map>
#include <vector>

std::vector<int> twoSum(const std::vector<int>& nums, int target) {
    std::unordered_map<int, int> seen;
    for (int i = 0; i < nums.size(); ++i) {
        int complement = target - nums[i];
        auto match = seen.find(complement);
        if (match != seen.end()) return {match->second, i};
        seen[nums[i]] = i;
    }
    return {};
}`,
        java: `import java.util.HashMap;
import java.util.Map;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer match = seen.get(target - nums[i]);
            if (match != null) return new int[]{match, i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`,
        python: `def two_sum(nums, target):
    seen = {}
    for i, value in enumerate(nums):
        complement = target - value
        if complement in seen:
            return [seen[complement], i]
        seen[value] = i
    return []`,
      },
    },
  ],
};
