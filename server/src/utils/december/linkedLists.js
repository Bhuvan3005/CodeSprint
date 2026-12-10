const problem = require('./editorial');

module.exports = [
  problem(876, 'Middle of the Linked List', 'middle-of-the-linked-list', 'Slow and fast pointers',
    'When one pointer moves two nodes per step, the other travels half as far.',
    'Start both pointers at the head. Advance the slow pointer once and the fast pointer twice while the fast pointer has a next node. The slow pointer lands at index floor(n/2), which is the second middle for even lengths.',
    'O(n)', 'O(1)',
    `ListNode* middleNode(ListNode* head) {
    auto slow = head, fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}`,
    `public ListNode middleNode(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    return slow;
}`,
    `def middleNode(self, head: Optional[ListNode]) -> Optional[ListNode]:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`),
  problem(234, 'Palindrome Linked List', 'palindrome-linked-list', 'Reverse and restore the second half',
    'Reversing the second half lets us compare the values from opposite ends.',
    'Find the end of the first half by moving slow one step and fast two until fewer than two steps remain. Reverse the suffix after slow, compare it with the prefix for the suffix length, then reverse it again to restore the input. The center of an odd list needs no comparison.',
    'O(n)', 'O(1)',
    `bool isPalindrome(ListNode* head) {
    if (!head) return true;
    auto reverse = [](ListNode* node) {
        ListNode* prev = nullptr;
        while (node) {
            auto next = node->next;
            node->next = prev;
            prev = node;
            node = next;
        }
        return prev;
    };
    auto slow = head, fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    auto tail = reverse(slow->next);
    bool equal = true;
    for (auto left = head, right = tail; right; left = left->next, right = right->next) {
        if (left->val != right->val) { equal = false; break; }
    }
    slow->next = reverse(tail);
    return equal;
}`,
    `private ListNode reverse(ListNode node) {
    ListNode prev = null;
    while (node != null) {
        ListNode next = node.next;
        node.next = prev;
        prev = node;
        node = next;
    }
    return prev;
}
public boolean isPalindrome(ListNode head) {
    if (head == null) return true;
    ListNode slow = head, fast = head;
    while (fast.next != null && fast.next.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    ListNode tail = reverse(slow.next);
    boolean equal = true;
    for (ListNode left = head, right = tail; right != null; left = left.next, right = right.next) {
        if (left.val != right.val) { equal = false; break; }
    }
    slow.next = reverse(tail);
    return equal;
}`,
    `def isPalindrome(self, head: Optional[ListNode]) -> bool:
    if not head:
        return True
    def reverse(node):
        prev = None
        while node:
            nxt = node.next
            node.next = prev
            prev, node = node, nxt
        return prev
    slow = fast = head
    while fast.next and fast.next.next:
        slow, fast = slow.next, fast.next.next
    tail = reverse(slow.next)
    left, right = head, tail
    equal = True
    while right:
        if left.val != right.val:
            equal = False
            break
        left, right = left.next, right.next
    slow.next = reverse(tail)
    return equal`),
  problem(160, 'Intersection of Two Linked Lists', 'intersection-of-two-linked-lists', 'Switch list heads',
    'Two pointers can cancel out the difference in prefix lengths by traversing both lists.',
    'Start one pointer in each list. When a pointer reaches null, send it to the other head. Each pointer travels both prefixes in opposite order, so they arrive together at the first shared node. If there is no shared node, they meet at null. Compare node identity rather than values.',
    'O(m + n)', 'O(1)',
    `ListNode* getIntersectionNode(ListNode* headA, ListNode* headB) {
    auto a = headA, b = headB;
    while (a != b) {
        a = a ? a->next : headB;
        b = b ? b->next : headA;
    }
    return a;
}`,
    `public ListNode getIntersectionNode(ListNode headA, ListNode headB) {
    ListNode a = headA, b = headB;
    while (a != b) {
        a = a == null ? headB : a.next;
        b = b == null ? headA : b.next;
    }
    return a;
}`,
    `def getIntersectionNode(self, headA: ListNode, headB: ListNode) -> Optional[ListNode]:
    a, b = headA, headB
    while a is not b:
        a = a.next if a else headB
        b = b.next if b else headA
    return a`),
  problem(206, 'Reverse Linked List', 'reverse-linked-list', 'Iterative pointer reversal',
    'The processed prefix can be reversed independently of the remaining suffix.',
    'Keep the head of the reversed prefix in prev. Save the current node’s original successor before pointing it back to prev. Advance to the saved successor. When no nodes remain, prev is the new head.',
    'O(n)', 'O(1)',
    `ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    while (head) {
        auto next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}`,
    `public ListNode reverseList(ListNode head) {
    ListNode prev = null;
    while (head != null) {
        ListNode next = head.next;
        head.next = prev;
        prev = head;
        head = next;
    }
    return prev;
}`,
    `def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
    prev = None
    while head:
        nxt = head.next
        head.next = prev
        prev, head = head, nxt
    return prev`),
  problem(21, 'Merge Two Sorted Lists', 'merge-two-sorted-lists', 'Merge with a dummy head',
    'The next smallest remaining node is always at one of the two heads.',
    'Use a dummy node to avoid handling the first insertion separately. Repeatedly attach the smaller head and advance that list. Once one list is exhausted, attach the remaining sorted suffix in one step.',
    'O(m + n)', 'O(1)',
    `ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
    ListNode dummy;
    auto tail = &dummy;
    while (list1 && list2) {
        if (list1->val <= list2->val) {
            tail->next = list1;
            list1 = list1->next;
        } else {
            tail->next = list2;
            list2 = list2->next;
        }
        tail = tail->next;
    }
    tail->next = list1 ? list1 : list2;
    return dummy.next;
}`,
    `public ListNode mergeTwoLists(ListNode list1, ListNode list2) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (list1 != null && list2 != null) {
        if (list1.val <= list2.val) {
            tail.next = list1;
            list1 = list1.next;
        } else {
            tail.next = list2;
            list2 = list2.next;
        }
        tail = tail.next;
    }
    tail.next = list1 != null ? list1 : list2;
    return dummy.next;
}`,
    `def mergeTwoLists(self, list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
    dummy = tail = ListNode(0)
    while list1 and list2:
        if list1.val <= list2.val:
            tail.next, list1 = list1, list1.next
        else:
            tail.next, list2 = list2, list2.next
        tail = tail.next
    tail.next = list1 if list1 else list2
    return dummy.next`),
  problem(141, 'Linked List Cycle', 'linked-list-cycle', 'Floyd’s cycle detection',
    'Inside a cycle, a fast pointer gains one node per iteration on a slow pointer.',
    'Move slow one step and fast two. If fast reaches the end, the list is acyclic. Otherwise the relative gap in the cycle decreases by one modulo the cycle length until both pointers reference the same node. Compare them after moving.',
    'O(n)', 'O(1)',
    `bool hasCycle(ListNode* head) {
    auto slow = head, fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}`,
    `public boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) return true;
    }
    return false;
}`,
    `def hasCycle(self, head: Optional[ListNode]) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False`),
  problem(142, 'Linked List Cycle II', 'linked-list-cycle-ii', 'Find the cycle entry with Floyd’s algorithm',
    'At the first meeting, the slow pointer has traveled a whole number of cycle lengths in total.',
    'Find the meeting point with slow and fast pointers. For prefix length a, cycle length L, and meeting offset b, the distance difference gives a + b ≡ 0 (mod L). Move one pointer to the head and keep the other at the meeting point. Advancing both one step at a time makes them meet at the entry after a steps.',
    'O(n)', 'O(1)',
    `ListNode* detectCycle(ListNode* head) {
    auto slow = head, fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            auto entry = head;
            while (entry != slow) {
                entry = entry->next;
                slow = slow->next;
            }
            return entry;
        }
    }
    return nullptr;
}`,
    `public ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {
            ListNode entry = head;
            while (entry != slow) {
                entry = entry.next;
                slow = slow.next;
            }
            return entry;
        }
    }
    return null;
}`,
    `def detectCycle(self, head: Optional[ListNode]) -> Optional[ListNode]:
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            entry = head
            while entry is not slow:
                entry, slow = entry.next, slow.next
            return entry
    return None`),
  problem(2095, 'Delete the Middle Node of a Linked List', 'delete-the-middle-node-of-a-linked-list', 'Find the predecessor of the middle',
    'Removing the middle requires the node immediately before it.',
    'A one-node list becomes empty. Otherwise, start slow and fast at the head and retain the previous slow pointer before each advance. Slow finishes at index floor(n/2), including the second middle of an even list. Link previous directly to slow.next.',
    'O(n)', 'O(1)',
    `ListNode* deleteMiddle(ListNode* head) {
    if (!head || !head->next) return nullptr;
    auto slow = head, fast = head;
    ListNode* prev = nullptr;
    while (fast && fast->next) {
        prev = slow;
        slow = slow->next;
        fast = fast->next->next;
    }
    prev->next = slow->next;
    return head;
}`,
    `public ListNode deleteMiddle(ListNode head) {
    if (head == null || head.next == null) return null;
    ListNode slow = head, fast = head, prev = null;
    while (fast != null && fast.next != null) {
        prev = slow;
        slow = slow.next;
        fast = fast.next.next;
    }
    prev.next = slow.next;
    return head;
}`,
    `def deleteMiddle(self, head: Optional[ListNode]) -> Optional[ListNode]:
    if not head or not head.next:
        return None
    slow = fast = head
    prev = None
    while fast and fast.next:
        prev, slow, fast = slow, slow.next, fast.next.next
    prev.next = slow.next
    return head`),
  problem(2, 'Add Two Numbers', 'add-two-numbers', 'Digit-by-digit addition',
    'The lists store least-significant digits first, which is the order needed to propagate a carry.',
    'Walk the two inputs together, treating an exhausted list as zero. Write total modulo 10 and carry integer division by 10 into the next position. Continue after both lists end if a carry remains.',
    'O(max(m, n))', 'O(1) auxiliary, excluding the output list',
    `ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {
    ListNode dummy;
    auto tail = &dummy;
    int carry = 0;
    while (l1 || l2 || carry) {
        int total = carry;
        if (l1) { total += l1->val; l1 = l1->next; }
        if (l2) { total += l2->val; l2 = l2->next; }
        tail->next = new ListNode(total % 10);
        tail = tail->next;
        carry = total / 10;
    }
    return dummy.next;
}`,
    `public ListNode addTwoNumbers(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0), tail = dummy;
    int carry = 0;
    while (l1 != null || l2 != null || carry != 0) {
        int total = carry;
        if (l1 != null) { total += l1.val; l1 = l1.next; }
        if (l2 != null) { total += l2.val; l2 = l2.next; }
        tail.next = new ListNode(total % 10);
        tail = tail.next;
        carry = total / 10;
    }
    return dummy.next;
}`,
    `def addTwoNumbers(self, l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]:
    dummy = tail = ListNode(0)
    carry = 0
    while l1 or l2 or carry:
        total = carry
        if l1:
            total += l1.val
            l1 = l1.next
        if l2:
            total += l2.val
            l2 = l2.next
        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next
    return dummy.next`),
  problem(143, 'Reorder List', 'reorder-list', 'Split, reverse, and weave',
    'The desired order alternates between the first half forward and the second half backward.',
    'Find the last node of the first half and detach the suffix. Reverse that suffix iteratively, then weave one suffix node after each first-half node. Give the first half the extra node for odd lengths so weaving can stop when the suffix is exhausted.',
    'O(n)', 'O(1)',
    `void reorderList(ListNode* head) {
    if (!head || !head->next) return;
    auto slow = head, fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    auto node = slow->next;
    slow->next = nullptr;
    ListNode* right = nullptr;
    while (node) {
        auto next = node->next;
        node->next = right;
        right = node;
        node = next;
    }
    auto left = head;
    while (right) {
        auto nextLeft = left->next, nextRight = right->next;
        left->next = right;
        right->next = nextLeft;
        left = nextLeft;
        right = nextRight;
    }
}`,
    `public void reorderList(ListNode head) {
    if (head == null || head.next == null) return;
    ListNode slow = head, fast = head;
    while (fast.next != null && fast.next.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    ListNode node = slow.next, right = null;
    slow.next = null;
    while (node != null) {
        ListNode next = node.next;
        node.next = right;
        right = node;
        node = next;
    }
    ListNode left = head;
    while (right != null) {
        ListNode nextLeft = left.next, nextRight = right.next;
        left.next = right;
        right.next = nextLeft;
        left = nextLeft;
        right = nextRight;
    }
}`,
    `def reorderList(self, head: Optional[ListNode]) -> None:
    if not head or not head.next:
        return
    slow = fast = head
    while fast.next and fast.next.next:
        slow, fast = slow.next, fast.next.next
    node, slow.next = slow.next, None
    right = None
    while node:
        nxt = node.next
        node.next = right
        right, node = node, nxt
    left = head
    while right:
        next_left, next_right = left.next, right.next
        left.next, right.next = right, next_left
        left, right = next_left, next_right`),
];
