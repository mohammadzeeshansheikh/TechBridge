package com.techbridge.directory.controller;

import com.techbridge.directory.repository.CategoryRepository;
import com.techbridge.directory.service.BusinessRulesService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class MetaController {

    private final CategoryRepository categoryRepository;
    private final BusinessRulesService rules;

    @GetMapping("/meta")
    public Map<String, Object> getMeta() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("consultantPlans", BusinessRulesService.CONSULTANT_PLANS);
        res.put("clientPlans", BusinessRulesService.CLIENT_PLANS);
        res.put("budgetBrackets", BusinessRulesService.BUDGET_BRACKETS);
        res.put("categories", categoryRepository.findAll().stream().map(rules::toCategoryDto).toList());
        res.put("featuredAddonMonthlyUsd", 50);
        return res;
    }
}
