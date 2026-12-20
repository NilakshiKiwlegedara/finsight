package com.finsight_backend.controller;

import com.finsight_backend.entity.AllowancePlan;
import com.finsight_backend.repository.AllowancePlanRepository;
import com.finsight_backend.service.CurrentUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/allowance")
public class AllowanceController {
    private final CurrentUserService current;
    private final AllowancePlanRepository plans;

    public AllowanceController(CurrentUserService current, AllowancePlanRepository plans) {
        this.current = current;
        this.plans = plans;
    }

    public record Input(
        @NotNull LocalDate next,
        @NotNull @PositiveOrZero @Digits(integer=9, fraction=2) BigDecimal bills,
        @NotNull @PositiveOrZero @Digits(integer=9, fraction=2) BigDecimal savings,
        @NotNull @PositiveOrZero @Digits(integer=9, fraction=2) BigDecimal target,
        @NotNull @Size(max=60) String goal,
        AllowancePlan.Source balanceSource,
        @PositiveOrZero @Digits(integer=9, fraction=2) BigDecimal customBalance
    ) {
        @AssertTrue(message="Provide an available amount for a custom balance")
        public boolean isBalanceValid() {
            return balanceSource != AllowancePlan.Source.CUSTOM || customBalance != null;
        }
    }

    @GetMapping
    public ResponseEntity<AllowancePlan> read() {
        return plans.findById(current.getCurrentUser().getId())
            .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping
    public AllowancePlan save(@Valid @RequestBody Input input) {
        var plan = new AllowancePlan();
        plan.userId = current.getCurrentUser().getId();
        plan.balanceSource = input.balanceSource() == null ? AllowancePlan.Source.ALL_TIME : input.balanceSource();
        plan.customBalance = plan.balanceSource == AllowancePlan.Source.CUSTOM ? input.customBalance() : null;
        plan.next = input.next();
        plan.bills = input.bills();
        plan.savings = input.savings();
        plan.target = input.target();
        plan.goal = input.goal().strip();
        return plans.save(plan);
    }

    @DeleteMapping
    public ResponseEntity<Void> clear() {
        plans.deleteById(current.getCurrentUser().getId());
        return ResponseEntity.noContent().build();
    }
}
