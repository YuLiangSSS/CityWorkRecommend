package com.xiangyou.citywalk.service;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * DFA 敏感词过滤器：一次构建 Trie，O(n) 扫描文本。
 */
@Component
public class DfaFilter {

    private static final class Node {
        private final Map<Character, Node> children = new HashMap<>();
        private boolean end;
    }

    private final Node root = new Node();

    public DfaFilter() {
        String[] words = {
                "诈骗", "赌博", "博彩", "色情", "裸聊", "约炮", "暴力", "血腥", "涉毒", "毒品",
                "代刷", "刷单", "刷好评", "加微信", "加V", "私聊转账", "贷款", "套现", "洗钱",
                "外挂", "破解版", "木马", "病毒", "枪支", "管制刀具", "代开发票", "办证"
        };
        for (String word : words) {
            addWord(word);
        }
    }

    private void addWord(String word) {
        Node node = root;
        for (char c : word.toCharArray()) {
            node = node.children.computeIfAbsent(Character.toLowerCase(c), k -> new Node());
        }
        node.end = true;
    }

    public boolean containsSensitive(String text) {
        return !match(text).isEmpty();
    }

    public List<String> match(String text) {
        List<String> hits = new ArrayList<>();
        if (text == null || text.isEmpty()) {
            return hits;
        }
        String lower = text.toLowerCase();
        for (int i = 0; i < lower.length(); i++) {
            Node node = root;
            int j = i;
            while (j < lower.length() && node.children.containsKey(lower.charAt(j))) {
                node = node.children.get(lower.charAt(j));
                j++;
                if (node.end) {
                    hits.add(text.substring(i, j));
                }
            }
        }
        return hits;
    }

    public String sanitize(String text) {
        if (text == null) {
            return null;
        }
        String result = text;
        for (String hit : match(text)) {
            result = result.replace(hit, "*".repeat(hit.length()));
        }
        return result;
    }
}
