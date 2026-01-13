// 健身计划执行器 - 主应用逻辑

class FitnessApp {
    constructor() {
        this.plans = [];
        this.currentPlan = null;
        this.currentExecution = null;
        this.history = [];
        this.editingPlanId = null;

        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.render();
    }

    // ==================== 数据管理 ====================

    loadData() {
        try {
            const plansData = localStorage.getItem('fitnessPlans');
            const historyData = localStorage.getItem('fitnessHistory');
            const currentExecutionData = localStorage.getItem('currentExecution');

            if (plansData) {
                this.plans = JSON.parse(plansData);
            }

            if (historyData) {
                this.history = JSON.parse(historyData);
            }

            if (currentExecutionData) {
                this.currentExecution = JSON.parse(currentExecutionData);
                if (this.currentExecution) {
                    this.currentPlan = this.plans.find(p => p.id === this.currentExecution.planId);
                }
            }
        } catch (error) {
            console.error('加载数据失败:', error);
            this.plans = [];
            this.history = [];
        }
    }

    saveData() {
        try {
            localStorage.setItem('fitnessPlans', JSON.stringify(this.plans));
            localStorage.setItem('fitnessHistory', JSON.stringify(this.history));
            localStorage.setItem('currentExecution', JSON.stringify(this.currentExecution));
        } catch (error) {
            console.error('保存数据失败:', error);
            alert('保存数据失败，请检查浏览器存储空间');
        }
    }

    // ==================== 事件监听 ====================

    setupEventListeners() {
        // 视图切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchView(e.target.dataset.view));
        });

        // 计划管理
        document.getElementById('add-plan-btn').addEventListener('click', () => this.openPlanModal());
        document.getElementById('close-modal').addEventListener('click', () => this.closePlanModal());
        document.getElementById('cancel-modal').addEventListener('click', () => this.closePlanModal());
        document.getElementById('save-plan').addEventListener('click', () => this.savePlan());
        document.getElementById('add-exercise-btn').addEventListener('click', () => this.addExerciseInput());

        // 执行控制
        document.getElementById('go-to-plans').addEventListener('click', () => this.switchView('plans'));
        document.getElementById('stop-execution').addEventListener('click', () => this.stopExecution());
        document.getElementById('finish-workout').addEventListener('click', () => this.finishWorkout());

        // 模态框点击外部关闭
        document.getElementById('plan-modal').addEventListener('click', (e) => {
            if (e.target.id === 'plan-modal') {
                this.closePlanModal();
            }
        });
    }

    // ==================== 视图管理 ====================

    switchView(viewName) {
        // 更新标签按钮状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === viewName);
        });

        // 更新视图显示
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(`${viewName}-view`).classList.add('active');

        // 渲染对应视图
        if (viewName === 'plans') {
            this.renderPlans();
        } else if (viewName === 'execute') {
            this.renderExecution();
        } else if (viewName === 'history') {
            this.renderHistory();
        }
    }

    render() {
        this.renderPlans();
        this.renderExecution();
        this.renderHistory();
    }

    // ==================== 计划列表视图 ====================

    renderPlans() {
        const plansList = document.getElementById('plans-list');
        const emptyState = document.getElementById('empty-state');

        if (this.plans.length === 0) {
            plansList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        plansList.innerHTML = this.plans.map(plan => this.createPlanCard(plan)).join('');

        // 绑定事件
        this.plans.forEach(plan => {
            document.getElementById(`start-${plan.id}`).addEventListener('click', (e) => {
                e.stopPropagation();
                this.startPlan(plan.id);
            });
            document.getElementById(`edit-${plan.id}`).addEventListener('click', (e) => {
                e.stopPropagation();
                this.editPlan(plan.id);
            });
            document.getElementById(`delete-${plan.id}`).addEventListener('click', (e) => {
                e.stopPropagation();
                this.deletePlan(plan.id);
            });
        });
    }

    createPlanCard(plan) {
        const exerciseCount = plan.exercises.length;
        return `
            <div class="plan-card">
                <h3>${this.escapeHtml(plan.name)}</h3>
                <p>${this.escapeHtml(plan.description || '暂无描述')}</p>
                <div class="plan-meta">
                    <span>📋 ${exerciseCount} 个动作</span>
                </div>
                <div class="plan-actions">
                    <button class="btn btn-primary" id="start-${plan.id}">开始训练</button>
                    <button class="btn btn-secondary" id="edit-${plan.id}">编辑</button>
                    <button class="btn btn-danger" id="delete-${plan.id}">删除</button>
                </div>
            </div>
        `;
    }

    // ==================== 计划模态框 ====================

    openPlanModal(planId = null) {
        this.editingPlanId = planId;
        const modal = document.getElementById('plan-modal');
        const modalTitle = document.getElementById('modal-title');

        if (planId) {
            const plan = this.plans.find(p => p.id === planId);
            modalTitle.textContent = '编辑健身计划';
            document.getElementById('plan-name').value = plan.name;
            document.getElementById('plan-description').value = plan.description || '';

            // 加载动作
            const exercisesList = document.getElementById('exercises-list');
            exercisesList.innerHTML = '';
            plan.exercises.forEach((exercise, index) => {
                this.addExerciseInput(exercise, index);
            });
        } else {
            modalTitle.textContent = '新建健身计划';
            document.getElementById('plan-name').value = '';
            document.getElementById('plan-description').value = '';
            document.getElementById('exercises-list').innerHTML = '';
            this.addExerciseInput(); // 添加一个空的动作输入
        }

        modal.classList.add('active');
    }

    closePlanModal() {
        document.getElementById('plan-modal').classList.remove('active');
        this.editingPlanId = null;
    }

    addExerciseInput(exercise = null, index = null) {
        const exercisesList = document.getElementById('exercises-list');
        const exerciseIndex = index !== null ? index : exercisesList.children.length;

        const exerciseItem = document.createElement('div');
        exerciseItem.className = 'exercise-item';
        exerciseItem.dataset.index = exerciseIndex;

        exerciseItem.innerHTML = `
            <div class="exercise-item-header">
                <span class="exercise-number">动作 ${exerciseIndex + 1}</span>
                <button type="button" class="remove-exercise-btn">×</button>
            </div>
            <div class="exercise-inputs">
                <input type="text" placeholder="动作名称（如：卧推）"
                       value="${exercise ? this.escapeHtml(exercise.name) : ''}"
                       class="exercise-name-input" required>
                <input type="number" placeholder="组数"
                       value="${exercise ? exercise.sets : ''}"
                       min="1" max="20" class="exercise-sets-input" required>
                <input type="number" placeholder="次数"
                       value="${exercise ? exercise.reps : ''}"
                       min="1" max="100" class="exercise-reps-input" required>
            </div>
        `;

        exercisesList.appendChild(exerciseItem);

        // 绑定删除按钮
        exerciseItem.querySelector('.remove-exercise-btn').addEventListener('click', () => {
            exerciseItem.remove();
            this.updateExerciseNumbers();
        });
    }

    updateExerciseNumbers() {
        const exercisesList = document.getElementById('exercises-list');
        Array.from(exercisesList.children).forEach((item, index) => {
            item.dataset.index = index;
            item.querySelector('.exercise-number').textContent = `动作 ${index + 1}`;
        });
    }

    savePlan() {
        const name = document.getElementById('plan-name').value.trim();
        const description = document.getElementById('plan-description').value.trim();

        if (!name) {
            alert('请输入计划名称');
            return;
        }

        // 收集动作信息
        const exercises = [];
        const exerciseItems = document.querySelectorAll('.exercise-item');

        for (let item of exerciseItems) {
            const exerciseName = item.querySelector('.exercise-name-input').value.trim();
            const sets = parseInt(item.querySelector('.exercise-sets-input').value);
            const reps = parseInt(item.querySelector('.exercise-reps-input').value);

            if (!exerciseName || !sets || !reps) {
                alert('请完整填写所有动作信息');
                return;
            }

            exercises.push({ name: exerciseName, sets, reps });
        }

        if (exercises.length === 0) {
            alert('请至少添加一个动作');
            return;
        }

        if (this.editingPlanId) {
            // 编辑现有计划
            const plan = this.plans.find(p => p.id === this.editingPlanId);
            plan.name = name;
            plan.description = description;
            plan.exercises = exercises;
        } else {
            // 创建新计划
            const newPlan = {
                id: Date.now().toString(),
                name,
                description,
                exercises,
                createdAt: new Date().toISOString()
            };
            this.plans.push(newPlan);
        }

        this.saveData();
        this.closePlanModal();
        this.renderPlans();
    }

    editPlan(planId) {
        this.openPlanModal(planId);
    }

    deletePlan(planId) {
        if (confirm('确定要删除这个计划吗？')) {
            this.plans = this.plans.filter(p => p.id !== planId);

            // 如果删除的是正在执行的计划
            if (this.currentPlan && this.currentPlan.id === planId) {
                this.currentPlan = null;
                this.currentExecution = null;
            }

            this.saveData();
            this.renderPlans();
        }
    }

    // ==================== 执行视图 ====================

    startPlan(planId) {
        const plan = this.plans.find(p => p.id === planId);
        if (!plan) return;

        if (this.currentExecution) {
            if (!confirm('当前有正在进行的训练，是否结束并开始新的训练？')) {
                return;
            }
        }

        this.currentPlan = plan;
        this.currentExecution = {
            planId: plan.id,
            planName: plan.name,
            startTime: new Date().toISOString(),
            exercises: plan.exercises.map(ex => ({
                name: ex.name,
                targetSets: ex.sets,
                targetReps: ex.reps,
                completedSets: []
            }))
        };

        this.saveData();
        this.switchView('execute');
    }

    renderExecution() {
        const noSelection = document.getElementById('no-plan-selected');
        const executionContent = document.getElementById('execution-content');

        if (!this.currentExecution) {
            noSelection.style.display = 'block';
            executionContent.style.display = 'none';
            return;
        }

        noSelection.style.display = 'none';
        executionContent.style.display = 'block';

        // 更新标题和进度
        document.getElementById('current-plan-name').textContent = this.currentExecution.planName;

        const completedCount = this.currentExecution.exercises.filter(
            ex => ex.completedSets.length >= ex.targetSets
        ).length;
        const totalCount = this.currentExecution.exercises.length;

        document.getElementById('completed-exercises').textContent = completedCount;
        document.getElementById('total-exercises').textContent = totalCount;

        // 渲染动作列表
        const exercisesList = document.getElementById('exercises-execution-list');
        exercisesList.innerHTML = this.currentExecution.exercises.map((ex, index) =>
            this.createExerciseExecutionCard(ex, index)
        ).join('');

        // 绑定复选框事件
        this.currentExecution.exercises.forEach((ex, exIndex) => {
            for (let setIndex = 0; setIndex < ex.targetSets; setIndex++) {
                const checkbox = document.getElementById(`set-${exIndex}-${setIndex}`);
                if (checkbox) {
                    checkbox.addEventListener('change', () => {
                        this.toggleSet(exIndex, setIndex);
                    });
                }
            }
        });
    }

    createExerciseExecutionCard(exercise, index) {
        const isCompleted = exercise.completedSets.length >= exercise.targetSets;
        const completedClass = isCompleted ? 'completed' : '';

        const setsHtml = Array.from({ length: exercise.targetSets }, (_, i) => {
            const isChecked = exercise.completedSets.includes(i);
            const checkedClass = isChecked ? 'checked' : '';
            return `
                <label class="set-checkbox ${checkedClass}">
                    <input type="checkbox" id="set-${index}-${i}" ${isChecked ? 'checked' : ''}>
                    <span>第 ${i + 1} 组</span>
                </label>
            `;
        }).join('');

        return `
            <div class="exercise-execution-card ${completedClass}">
                <div class="exercise-name">${this.escapeHtml(exercise.name)}</div>
                <div class="exercise-target">目标：${exercise.targetSets} 组 × ${exercise.targetReps} 次</div>
                <div class="sets-tracker">
                    ${setsHtml}
                </div>
                <div class="exercise-progress">
                    已完成：${exercise.completedSets.length} / ${exercise.targetSets} 组
                </div>
            </div>
        `;
    }

    toggleSet(exerciseIndex, setIndex) {
        const exercise = this.currentExecution.exercises[exerciseIndex];
        const setIndexPos = exercise.completedSets.indexOf(setIndex);

        if (setIndexPos > -1) {
            exercise.completedSets.splice(setIndexPos, 1);
        } else {
            exercise.completedSets.push(setIndex);
            exercise.completedSets.sort((a, b) => a - b);
        }

        this.saveData();
        this.renderExecution();
    }

    stopExecution() {
        if (confirm('确定要结束当前训练吗？进度将不会被保存。')) {
            this.currentPlan = null;
            this.currentExecution = null;
            this.saveData();
            this.switchView('plans');
        }
    }

    finishWorkout() {
        if (!this.currentExecution) return;

        const completedCount = this.currentExecution.exercises.filter(
            ex => ex.completedSets.length >= ex.targetSets
        ).length;

        if (completedCount < this.currentExecution.exercises.length) {
            if (!confirm('还有动作未完成，确定要结束训练吗？')) {
                return;
            }
        }

        // 保存到历史记录
        const historyEntry = {
            id: Date.now().toString(),
            planName: this.currentExecution.planName,
            startTime: this.currentExecution.startTime,
            endTime: new Date().toISOString(),
            exercises: this.currentExecution.exercises.map(ex => ({
                name: ex.name,
                targetSets: ex.targetSets,
                targetReps: ex.targetReps,
                completedSets: ex.completedSets.length
            }))
        };

        this.history.unshift(historyEntry);

        // 只保留最近50条记录
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }

        this.currentPlan = null;
        this.currentExecution = null;
        this.saveData();

        alert('训练完成！已保存到历史记录');
        this.switchView('history');
    }

    // ==================== 历史记录视图 ====================

    renderHistory() {
        const historyList = document.getElementById('history-list');
        const emptyState = document.getElementById('history-empty-state');

        if (this.history.length === 0) {
            historyList.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        historyList.innerHTML = this.history.map(entry => this.createHistoryCard(entry)).join('');
    }

    createHistoryCard(entry) {
        const startDate = new Date(entry.startTime);
        const endDate = new Date(entry.endTime);
        const duration = Math.round((endDate - startDate) / 60000); // 分钟

        const exercisesHtml = entry.exercises.map(ex => `
            <div class="history-exercise">
                <div class="history-exercise-name">${this.escapeHtml(ex.name)}</div>
                <div class="history-exercise-sets">
                    完成 ${ex.completedSets} / ${ex.targetSets} 组 × ${ex.targetReps} 次
                </div>
            </div>
        `).join('');

        return `
            <div class="history-card">
                <div class="history-header">
                    <div>
                        <div class="history-plan-name">${this.escapeHtml(entry.planName)}</div>
                        <div class="history-date">
                            ${this.formatDate(startDate)} · ${duration} 分钟
                        </div>
                    </div>
                </div>
                <div class="history-exercises">
                    ${exercisesHtml}
                </div>
            </div>
        `;
    }

    // ==================== 工具函数 ====================

    formatDate(date) {
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) {
            return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        } else if (days === 1) {
            return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        } else if (days < 7) {
            return `${days}天前`;
        } else {
            const year = date.getFullYear();
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            return `${year}-${month}-${day}`;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.fitnessApp = new FitnessApp();
});
